import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { INITIAL_ADDRESSES } from '../data/catalog';
import type {
  Address,
  AuthProviderKind,
  BagItem,
  DeliverySlot,
  OrderReceipt,
  PaymentMethodType,
  UserOrderRecord,
  UserProfile,
} from '../types/store';

// Volumetric bounds matching firebase-blueprint.json & firestore.rules
const BOUNDS = {
  maxNameLen: 100,
  maxEmailLen: 160,
  maxPhoneLen: 20,
  maxCityLen: 60,
  maxPhotoLen: 500,
  maxWishlist: 20,
  maxBag: 30,
  maxAddresses: 10,
  maxOrderItems: 30,
} as const;

export interface StoreSnapshotForSync {
  wishlistIds: string[];
  bagItems: BagItem[];
  addresses: Address[];
  selectedAddressId: string;
  lastPaymentMethod: PaymentMethodType;
  deliverySlot: DeliverySlot;
  appliedCouponCode: string | null;
}

export interface EmailSignupInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  preferredCity: string;
}

export interface EmailSigninInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  displayName: string;
  phone: string;
  preferredCity: string;
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeBagItems(items: BagItem[]): BagItem[] {
  return items
    .filter(
      (i) =>
        i &&
        typeof i.productId === 'string' &&
        typeof i.variantId === 'string' &&
        typeof i.quantity === 'number' &&
        i.quantity >= 1
    )
    .slice(0, BOUNDS.maxBag)
    .map((i) => ({
      productId: i.productId.slice(0, 60),
      variantId: i.variantId.slice(0, 60),
      quantity: Math.min(10, Math.max(1, Math.round(i.quantity))),
    }));
}

function sanitizeAddresses(addresses: Address[]): Address[] {
  return addresses
    .filter((a) => a && typeof a.id === 'string' && typeof a.fullName === 'string')
    .slice(0, BOUNDS.maxAddresses)
    .map((a) => ({
      id: clampString(a.id, 60),
      label: clampString(a.label || 'Home', 30),
      fullName: clampString(a.fullName, 100),
      phone: clampString(a.phone, 20),
      line1: clampString(a.line1, 160),
      ...(a.line2 ? { line2: clampString(a.line2, 120) } : {}),
      city: clampString(a.city, 60),
      state: clampString(a.state, 60),
      pincode: clampString(a.pincode, 12),
    }));
}

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Previous sign-in request was cancelled. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Double-check your credentials or sign in with Google.';
    case 'auth/operation-not-allowed':
      return 'Email & password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password). Google sign-in is active now.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Unable to complete authentication.';
  }
}

export function useFirebaseAccount(
  localSnapshot: StoreSnapshotForSync,
  onHydrateFromCloud: (cloudData: StoreSnapshotForSync) => void
) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<UserOrderRecord[]>([]);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const hydratedUidRef = useRef<string | null>(null);
  const lastSyncedJsonRef = useRef<string>('');
  const pendingSignupDetailsRef = useRef<{
    displayName: string;
    phone: string;
    preferredCity: string;
    authProvider: AuthProviderKind;
  } | null>(null);

  const snapshotRef = useRef(localSnapshot);
  snapshotRef.current = localSnapshot;

  const hydrateCallbackRef = useRef(onHydrateFromCloud);
  hydrateCallbackRef.current = onHydrateFromCloud;

  if (fatalError) {
    throw fatalError;
  }

  const loadUserOrders = useCallback(async (uid: string) => {
    const ordersPath = `users/${uid}/orders`;
    try {
      const q = query(
        collection(db, 'users', uid, 'orders'),
        where('uid', '==', uid),
        limit(15)
      );
      const snap = await getDocs(q);
      const loaded: UserOrderRecord[] = [];
      snap.forEach((d) => {
        loaded.push(d.data() as UserOrderRecord);
      });
      loaded.sort((a, b) => (b.placedAtIso || '').localeCompare(a.placedAtIso || ''));
      setOrders(loaded);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, ordersPath);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);

      if (!fbUser) {
        hydratedUidRef.current = null;
        lastSyncedJsonRef.current = '';
        setProfile(null);
        setOrders([]);
        return;
      }

      const userDocPath = `users/${fbUser.uid}`;
      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          const curLocal = snapshotRef.current;

          // Merge any guest bag items if cloud bag is empty
          const mergedBag =
            Array.isArray(data.bagItems) && data.bagItems.length > 0
              ? data.bagItems
              : curLocal.bagItems;
          const mergedWishlist = Array.from(
            new Set([...(data.wishlistIds || []), ...curLocal.wishlistIds])
          ).slice(0, BOUNDS.maxWishlist);
          const mergedAddresses =
            Array.isArray(data.addresses) && data.addresses.length > 0
              ? data.addresses
              : curLocal.addresses;

          const mergedSnapshot: StoreSnapshotForSync = {
            bagItems: sanitizeBagItems(mergedBag),
            wishlistIds: mergedWishlist,
            addresses: sanitizeAddresses(mergedAddresses),
            selectedAddressId:
              data.selectedAddressId || mergedAddresses[0]?.id || INITIAL_ADDRESSES[0].id,
            lastPaymentMethod: data.lastPaymentMethod || curLocal.lastPaymentMethod,
            deliverySlot: data.deliverySlot || curLocal.deliverySlot,
            appliedCouponCode:
              data.appliedCouponCode !== undefined
                ? data.appliedCouponCode || null
                : curLocal.appliedCouponCode,
          };

          lastSyncedJsonRef.current = JSON.stringify({
            wishlistIds: mergedSnapshot.wishlistIds,
            bagItems: mergedSnapshot.bagItems,
            addresses: mergedSnapshot.addresses,
            selectedAddressId: mergedSnapshot.selectedAddressId,
            lastPaymentMethod: mergedSnapshot.lastPaymentMethod,
            deliverySlot: mergedSnapshot.deliverySlot,
            appliedCouponCode: mergedSnapshot.appliedCouponCode ?? '',
          });

          hydratedUidRef.current = fbUser.uid;
          setProfile({
            ...data,
            wishlistIds: mergedSnapshot.wishlistIds,
            bagItems: mergedSnapshot.bagItems,
            addresses: mergedSnapshot.addresses,
          });
          hydrateCallbackRef.current(mergedSnapshot);
        } else {
          // First time profile creation
          const pending = pendingSignupDetailsRef.current;
          pendingSignupDetailsRef.current = null;
          const providerId = fbUser.providerData[0]?.providerId;
          const authProvider: AuthProviderKind =
            pending?.authProvider ?? (providerId === 'password' ? 'password' : 'google');
          const curLocal = snapshotRef.current;

          const resolvedName = clampString(
            pending?.displayName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Studio Member',
            BOUNDS.maxNameLen
          );
          const resolvedPhone = clampString(pending?.phone || '', BOUNDS.maxPhoneLen);
          const resolvedCity = clampString(pending?.preferredCity || '', BOUNDS.maxCityLen);

          const initialProfile: UserProfile = {
            uid: fbUser.uid,
            displayName: resolvedName || 'Studio Member',
            email: clampString(fbUser.email || '', BOUNDS.maxEmailLen) || 'member@aakaar.in',
            phone: resolvedPhone,
            preferredCity: resolvedCity,
            photoURL: clampString(fbUser.photoURL || '', BOUNDS.maxPhotoLen),
            authProvider,
            wishlistIds: curLocal.wishlistIds.slice(0, BOUNDS.maxWishlist),
            bagItems: sanitizeBagItems(curLocal.bagItems),
            addresses: sanitizeAddresses(curLocal.addresses),
            selectedAddressId: clampString(
              curLocal.selectedAddressId || curLocal.addresses[0]?.id || INITIAL_ADDRESSES[0].id,
              80
            ),
            lastPaymentMethod: curLocal.lastPaymentMethod,
            deliverySlot: curLocal.deliverySlot,
            appliedCouponCode: clampString(curLocal.appliedCouponCode ?? '', 40),
          };

          await setDoc(userRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          lastSyncedJsonRef.current = JSON.stringify({
            wishlistIds: initialProfile.wishlistIds,
            bagItems: initialProfile.bagItems,
            addresses: initialProfile.addresses,
            selectedAddressId: initialProfile.selectedAddressId,
            lastPaymentMethod: initialProfile.lastPaymentMethod,
            deliverySlot: initialProfile.deliverySlot,
            appliedCouponCode: initialProfile.appliedCouponCode,
          });
          hydratedUidRef.current = fbUser.uid;
          setProfile(initialProfile);
        }

        await loadUserOrders(fbUser.uid);
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, userDocPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    });

    return () => unsub();
  }, [loadUserOrders]);

  // Debounced cloud sync when local store changes for signed-in users
  useEffect(() => {
    if (!authReady || !user || hydratedUidRef.current !== user.uid) return;

    const nextSyncPayload = {
      wishlistIds: localSnapshot.wishlistIds.slice(0, BOUNDS.maxWishlist),
      bagItems: sanitizeBagItems(localSnapshot.bagItems),
      addresses: sanitizeAddresses(localSnapshot.addresses),
      selectedAddressId: clampString(localSnapshot.selectedAddressId, 80),
      lastPaymentMethod: localSnapshot.lastPaymentMethod,
      deliverySlot: localSnapshot.deliverySlot,
      appliedCouponCode: clampString(localSnapshot.appliedCouponCode ?? '', 40),
    };

    const nextJson = JSON.stringify(nextSyncPayload);
    if (nextJson === lastSyncedJsonRef.current) return;

    const timer = window.setTimeout(async () => {
      const userDocPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...nextSyncPayload,
          updatedAt: serverTimestamp(),
        });
        lastSyncedJsonRef.current = nextJson;
        setProfile((prev) => (prev ? { ...prev, ...nextSyncPayload } : prev));
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, userDocPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [authReady, user, localSnapshot]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (error) {
      setAuthError(formatAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signUpWithEmail = useCallback(async (input: EmailSignupInput): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cleanName = clampString(input.fullName, BOUNDS.maxNameLen);
      const cleanEmail = clampString(input.email, BOUNDS.maxEmailLen);
      const cleanPhone = clampString(input.phone.replace(/\D/g, '').slice(0, 10), BOUNDS.maxPhoneLen);
      const cleanCity = clampString(input.preferredCity, BOUNDS.maxCityLen);

      pendingSignupDetailsRef.current = {
        displayName: cleanName,
        phone: cleanPhone,
        preferredCity: cleanCity,
        authProvider: 'password',
      };

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      return true;
    } catch (error) {
      pendingSignupDetailsRef.current = null;
      setAuthError(formatAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (input: EmailSigninInput): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, input.email.trim(), input.password);
      return true;
    } catch (error) {
      setAuthError(formatAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const updateAccountDetails = useCallback(
    async (input: ProfileUpdateInput): Promise<boolean> => {
      if (!user) return false;
      setAuthBusy(true);
      setAuthError(null);
      const userDocPath = `users/${user.uid}`;
      try {
        const displayName = clampString(input.displayName, BOUNDS.maxNameLen) || 'Studio Member';
        const phone = clampString(input.phone.replace(/\D/g, '').slice(0, 10), BOUNDS.maxPhoneLen);
        const preferredCity = clampString(input.preferredCity, BOUNDS.maxCityLen);

        if (user.displayName !== displayName) {
          await updateProfile(user, { displayName });
        }
        await updateDoc(doc(db, 'users', user.uid), {
          displayName,
          phone,
          preferredCity,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, displayName, phone, preferredCity } : prev));
        return true;
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, userDocPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [user]
  );

  const recordOrder = useCallback(
    async (receipt: OrderReceipt) => {
      if (!user) return;
      const safeOrderId = receipt.orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (!safeOrderId) return;
      const orderPath = `users/${user.uid}/orders/${safeOrderId}`;
      try {
        const orderRecord: UserOrderRecord = {
          uid: user.uid,
          orderId: safeOrderId,
          status: receipt.status,
          placedAtIso: clampString(receipt.placedAtIso, 48),
          estimatedDelivery: clampString(receipt.estimatedDelivery, 80),
          deliverySlotLabel: clampString(receipt.deliverySlotLabel, 60),
          paymentMethodLabel: clampString(receipt.paymentMethodLabel, 120),
          amountPayable: Math.max(0, Math.round(receipt.totals.amountPayable)),
          itemCount: Math.max(1, Math.min(100, Math.round(receipt.totals.itemCount))),
          appliedCouponCode: clampString(receipt.appliedCouponCode ?? '', 40),
          items: receipt.items.slice(0, BOUNDS.maxOrderItems).map((item) => ({
            productId: clampString(item.product.id, 60),
            name: clampString(item.product.name, 100),
            variantLabel: clampString(item.variant.label, 60),
            quantity: Math.min(10, Math.max(1, Math.round(item.quantity))),
            linePrice: Math.max(0, Math.round(item.linePrice)),
          })),
        };

        await setDoc(doc(db, 'users', user.uid, 'orders', safeOrderId), {
          ...orderRecord,
          createdAt: serverTimestamp(),
        });

        setOrders((prev) => [orderRecord, ...prev.filter((o) => o.orderId !== safeOrderId)]);
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, orderPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [user]
  );

  const signOutAccount = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(formatAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return {
    authReady,
    user,
    profile,
    orders,
    authBusy,
    authError,
    clearAuthError,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    updateAccountDetails,
    recordOrder,
    signOutAccount,
  };
}
