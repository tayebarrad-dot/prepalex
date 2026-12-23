const e = import.meta.env
export const firebaseConfig = { apiKey: e.VITE_FIREBASE_API_KEY as string, authDomain: e.VITE_FIREBASE_AUTH_DOMAIN as string, projectId: e.VITE_FIREBASE_PROJECT_ID as string, appId: e.VITE_FIREBASE_APP_ID as string }
export const isCloud = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
