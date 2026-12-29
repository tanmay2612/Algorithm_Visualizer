import { create } from 'zustand';

type SavedCase = { name: string; algorithm: string; input: string; expected: string };
type User = { uid: string; email: string };
interface FavoritesState {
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
const sdk = (part: string) => import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.5.1/firebase-' + part + '.js');

async function connect() {
  const [app, auth, db] = await Promise.all([sdk('app'), sdk('auth'), sdk('database')]);
  const client = app.initializeApp(config);
  const account = auth.getAuth(client);
  const database = db.getDatabase(client);
  let unsubscribe: (() => void) | undefined;
  auth.onAuthStateChanged(account, (user: User | null) => {
    unsubscribe?.();
    const update = useFavoritesStore.setState;
    update({ user, ready: true, cases: [], favoriteIds: user ? [] : guestStars(), error: '' });
    if (!user) return;
    unsubscribe = db.onValue(db.ref(database, 'users/' + user.uid), (snapshot: {
      val: () => { favorites?: Record<string, boolean>; cases?: Record<string, SavedCase> } | null;
    }) => {
      if (useFavoritesStore.getState().user?.uid !== user.uid) return;
      const data = snapshot.val();
      update({
        favoriteIds: Object.keys(data?.favorites ?? {}),
        cases: Object.entries(data?.cases ?? {}).reverse().map(([id, item]) => ({ ...item, id })),
        error: '',
      });
    }, () => {
      if (useFavoritesStore.getState().user?.uid === user.uid) update({ error: 'Could not sync your library. Please sign in again.' });
    });
  });
  return { auth, account, db, database };
}

const connection = connect().catch(() => {
  useFavoritesStore.setState({ ready: true, error: 'Account service unavailable. Reload to reconnect.' });
  return null;
});

export const useFavoritesStore = create<FavoritesState>((set, get) => {
  async function write(path: string, value: SavedCase | true | null) {
    const uid = get().user?.uid;
    const client = await connection;
    if (!uid || !client || client.account.currentUser?.uid !== uid) throw new Error('Sign in again.');
    const { database, db } = client;
    const target = db.ref(database, 'users/' + uid + '/' + path);
    await db.set(path === 'cases' ? db.push(target) : target, value);
  }

  return {
    ready: false, user: null, error: '', cases: [], favoriteIds: guestStars(),
    isFavorite: id => get().favoriteIds.includes(id),
    toggleFavorite: id => {
      const { user, favoriteIds } = get();
      const remove = favoriteIds.includes(id);
      if (user) {
        void write('favorites/' + id, remove ? null : true).catch(() => set({ error: 'Could not update favorite.' }));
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
      if (mode === 'reset') await auth.sendPasswordResetEmail(account, email);
      else if (mode === 'register') await auth.createUserWithEmailAndPassword(account, email, password);
      else await auth.signInWithEmailAndPassword(account, email, password);
    },
    logout: async () => {
      const client = await connection;
      if (client) await client.auth.signOut(client.account);
    },
    saveCase: item => write('cases', item),
    removeCase: id => write('cases/' + id, null),
  };
});
