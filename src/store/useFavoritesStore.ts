import { create } from 'zustand';
import { sdk } from '@/store/firebaseSdk';

type SavedCase = { name: string; algorithm: string; input: string; expected: string };
type User = { uid: string; email: string | null };
interface FavoritesState {
  // Firebase can restore an identity without this tab opting into its library.
  sessionUser: User | null;
  resume: (uid: string) => Promise<void>;
  user: User | null;
  ready: boolean;
  error: string;
  favoriteIds: string[];
  cases: (SavedCase & { id: string })[];
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  authenticate: (email: string, password: string, mode: 'login' | 'register' | 'reset') => Promise<void>;
  logout: () => Promise<void>;
  saveCase: (item: SavedCase) => Promise<void>;
  removeCase: (id: string) => Promise<void>;
}

// Keep guest stars on the device and subscribe only to the current account.
function guestStars(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem('vae-favorites') || '{}').state?.favoriteIds;
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

const config = {
  apiKey: "AIzaSyDMyOKJn3UkYd43zGRrU3fcjANniJLafag",
  authDomain: "algorithm-visualizer-300d8.firebaseapp.com",
  databaseURL: "https://algorithm-visualizer-300d8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "algorithm-visualizer-300d8",
  storageBucket: "algorithm-visualizer-300d8.firebasestorage.app",
  messagingSenderId: "232052812416",
  appId: "1:232052812416:web:a6c65e29889a233c199465"
};
async function connect() {
  const [app, auth, db] = await Promise.all([sdk('app'), sdk('auth'), sdk('database')]);
  const client = app.initializeApp(config);
  const account = auth.getAuth(client);
  const database = db.getDatabase(client);
  let unsubscribe: (() => void) | undefined;
  // resume creates a fresh object on each activation, even for the same UID.
  // A callback can outlive unsubscribe or precede the next auth notification.
  function isActive(user: User): boolean {
    return useFavoritesStore.getState().user === user && account.currentUser?.uid === user.uid;
  }

  function activate(user: User | null) {
    unsubscribe?.();
    unsubscribe = undefined;
    const update = useFavoritesStore.setState;
    update({ user, sessionUser: user, ready: true, cases: [], favoriteIds: user ? [] : guestStars(), error: '' });
    if (!user) return;
    unsubscribe = db.onValue(db.ref(database, 'users/' + user.uid), (snapshot: {
      val: () => { favorites?: Record<string, boolean>; cases?: Record<string, SavedCase> } | null;
    }) => {
      if (!isActive(user)) return;
      const data = snapshot.val();
      update({
        favoriteIds: Object.keys(data?.favorites ?? {}),
        cases: Object.entries(data?.cases ?? {}).reverse().map(([id, item]) => ({ ...item, id })),
        error: '',
      });
    }, () => {
      if (isActive(user)) update({ error: 'Could not sync your library. Please sign in again.' });
    });
  }

  auth.onAuthStateChanged(account, (identity: User | null) => {
    if (identity?.uid !== account.currentUser?.uid) return;
    const sessionUser = identity && { uid: identity.uid, email: identity.email };
    const { user } = useFavoritesStore.getState();
    if (user && user.uid !== sessionUser?.uid) {
      // A sign-out or account change in another tab invalidates this library.
      activate(null);
    }
    useFavoritesStore.setState({ sessionUser, ready: true });
  });

  function resume(uid: string) {
    const current = account.currentUser;
    if (!current || current.uid !== uid) throw new Error('Session changed.');
    activate({ uid, email: current.email });
  }
  return { auth, account, db, database, resume, isActive };
}

const connection = connect().catch(() => {
  useFavoritesStore.setState({ ready: true, error: 'Account service unavailable. Reload to reconnect.' });
  return null;
});

export const useFavoritesStore = create<FavoritesState>((set, get) => {
  async function write(path: string, value: SavedCase | true | null) {
    const user = get().user;
    const client = await connection;
    if (!user || !client || !client.isActive(user)) throw new Error('Sign in again.');
    const { database, db } = client;
    const target = db.ref(database, 'users/' + user.uid + '/' + path);
    await db.set(path === 'cases' ? db.push(target) : target, value);
  }

  return {
    ready: false, sessionUser: null, user: null, error: '', cases: [], favoriteIds: guestStars(),
    resume: async uid => {
      const client = await connection;
      if (!client) throw new Error('Account service unavailable.');
      client.resume(uid);
    },
    isFavorite: id => get().favoriteIds.includes(id),
    toggleFavorite: id => {
      const { user, favoriteIds } = get();
      const remove = favoriteIds.includes(id);
      if (user) {
        void write('favorites/' + id, remove ? null : true).catch(async () => {
          const client = await connection;
          if (client?.isActive(user)) set({ error: 'Could not update favorite.' });
        });
        return;
      }
      const ids = remove ? favoriteIds.filter(x => x !== id) : [...favoriteIds, id];
      set({ favoriteIds: ids });
      try {
        localStorage.setItem('vae-favorites', JSON.stringify({ state: { favoriteIds: ids }, version: 0 }));
      } catch { set({ error: 'Guest favorites will only last until you reload.' }); }
    },
    authenticate: async (email, password, mode) => {
      const client = await connection;
      if (!client) throw new Error();
      const { auth, account } = client;
      if (mode === 'reset') {
        await auth.sendPasswordResetEmail(account, email);
        return;
      }
      const credential = mode === 'register'
        ? await auth.createUserWithEmailAndPassword(account, email, password)
        : await auth.signInWithEmailAndPassword(account, email, password);
      client.resume(credential.user.uid);
    },
    logout: async () => {
      const user = get().user;
      const client = await connection;
      if (!user || !client || !client.isActive(user)) throw new Error('Session changed.');
      await client.auth.signOut(client.account);
    },
    saveCase: item => write('cases', item),
    removeCase: id => write('cases/' + id, null),
  };
});
