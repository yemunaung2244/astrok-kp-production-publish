const unavailable = async () => { throw new Error('OFFLINE_EDITION'); };
export const apiOrigin = '';
export const publishableKey = '';
export const authClient = {
  auth: {
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: () => {},
  },
};
export const emailSignIn = unavailable;
export const emailSignUp = unavailable;
export const signOut = unavailable;
export const completeAuthCallbackFromUrl = async () => ({ handled: false });
export const signInWithGoogle = unavailable;
export const signInWithOAuthProvider = unavailable;
export const sendPasswordReset = unavailable;
export const updateUserPassword = unavailable;
export const resilientFetch = unavailable;
export const appRedirectUrl = () => undefined;
export const formatAuthError = error => String(error?.message || error);
