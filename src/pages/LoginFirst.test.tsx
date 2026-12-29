import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { bubbleSort } from "@/algorithms/sorting/bubbleSort";
import { TestCasePanel } from "@/components/panels/TestCasePanel";
import { RootLayout } from "@/layouts/RootLayout";
import FavoritesPage from "@/pages/FavoritesPage";
import { useFavoritesStore } from "@/store/useFavoritesStore";

type Identity = { uid: string; email: string | null };
type Listener = {
  next: (snapshot: { val: () => unknown }) => void;
  fail: () => void;
  stop: () => void;
};

// connect() runs on import. Hoist the entire SDK replacement, including
// initializeApp, to prevent even the first import from touching the CDN.
const firebase = vi.hoisted(() => {
  const account: { currentUser: Identity | null } = { currentUser: null };
  let notify: (identity: Identity | null) => void = () => {
    throw new Error("Auth observer has not registered");
  };
  function publish(identity: Identity | null) {
    account.currentUser = identity;
    notify(identity);
  }
  const listeners: Listener[] = [];
  const auth = {
    getAuth: vi.fn(() => account),
    onAuthStateChanged: vi.fn((_: unknown, callback: typeof notify) => {
      notify = callback;
    }),
    signInWithEmailAndPassword: vi.fn<() => Promise<{ user: Identity }>>(),
    createUserWithEmailAndPassword: vi.fn<() => Promise<{ user: Identity }>>(),
    sendPasswordResetEmail: vi.fn(async () => undefined),
    signOut: vi.fn(async () => publish(null)),
  };
  const database = {
    getDatabase: () => ({}),
    ref: (_: unknown, path: string) => path,
    push: vi.fn((path: string) => path + "/new-id"),
    set: vi.fn(
      (_path: string, _value: unknown): Promise<void> => Promise.resolve(),
    ),
    onValue: vi.fn(
      (_path: string, next: Listener["next"], fail: Listener["fail"]) => {
        const stop = vi.fn();
        listeners.push({ next, fail, stop });
        return stop;
      },
    ),
  };
  return {
    account,
    auth,
    database,
    listeners,
    publish,
    deliver: (identity: Identity | null) => notify(identity),
    app: { initializeApp: vi.fn(() => ({})) },
  };
});

vi.mock("@/store/firebaseSdk", () => ({
  sdk: async (part: "app" | "auth" | "database") => firebase[part],
}));

// Keep the actual login form, library, Zustand store, router outlet and case
// editor. Avoid rendering unrelated navigation/search widgets in jsdom.
vi.mock("@/components/layout", () => ({
  Navbar: () => null,
  Footer: () => null,
  Sidebar: () => null,
  MobileDrawer: () => null,
}));

const alice = { uid: "a", email: "alice@example.test" };
const bob = { uid: "b", email: "bob@example.test" };
const saved = {
  name: "Pair",
  input: "8, 3",
  expected: "3, 8",
  algorithm: bubbleSort.id,
};
const deepLink = "/algorithm/sorting/bubble-sort?case=pair#custom-case";
const state = useFavoritesStore.getState;
const { auth, database, listeners } = firebase;
const button = (name: string) => screen.getByRole("button", { name });
const guest = () => fireEvent.click(button("Continue as guest"));
const publish = (user: Identity | null) => act(() => firebase.publish(user));
const deliverCase = (listener: Listener) =>
  act(() => {
    listener.next({
      val: () => ({
        favorites: { [bubbleSort.id]: true },
        cases: { pair: saved },
      }),
    });
  });

function mount(path = "/") {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: <RootLayout />,
        children: [
          { index: true, element: <p>Home content</p> },
          { path: "login", element: <FavoritesPage /> },
          { path: "favorites", element: <FavoritesPage /> },
          { path: "algorithms", element: <p>Browse content</p> },
          {
            path: "algorithm/:category/:name",
            element: (
              <TestCasePanel algorithm={bubbleSort} onVisualize={vi.fn()} />
            ),
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  const view = render(<RouterProvider router={router} />);
  return { router, unmount: view.unmount };
}

function submit(email: string, label = "Log in") {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/^Password/), {
    target: { value: "example-only" },
  });
  fireEvent.click(button(label));
}

beforeAll(async () => {
  await vi.waitFor(() =>
    expect(auth.onAuthStateChanged).toHaveBeenCalledOnce(),
  );
});

let scrollDescriptor: PropertyDescriptor | undefined;
beforeEach(() => {
  scrollDescriptor = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "scrollIntoView",
  );
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  localStorage.removeItem("vae-favorites");
  firebase.publish(null);
  useFavoritesStore.setState(useFavoritesStore.getInitialState(), true);
  listeners.length = 0;
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  if (scrollDescriptor)
    Object.defineProperty(
      HTMLElement.prototype,
      "scrollIntoView",
      scrollDescriptor,
    );
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  localStorage.removeItem("vae-favorites");
});

describe("entry and in-app navigation", () => {
  it("offers guest entry while restoring, keeps Home reachable, and gates a fresh mount again", async () => {
    const { router, unmount } = mount();
    await screen.findByText("Loading...");
    expect(screen.queryByText("Home content")).not.toBeInTheDocument();
    guest();
    await screen.findByText("Browse content");
    publish(alice);
    await act(async () => {
      await router.navigate("/");
    });
    expect(screen.getByText("Home content")).toBeInTheDocument();
    await act(async () => {
      await router.navigate(-1);
    });
    expect(screen.getByText("Browse content")).toBeInTheDocument();
    expect(database.onValue).not.toHaveBeenCalled();
    unmount();
    router.dispose();
    mount();
    await screen.findByLabelText("Email");
    expect(
      screen.queryByRole("button", { name: "Continue as " + alice.email }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Home content")).not.toBeInTheDocument();
  });

  it("requires credentials before activating a restored identity", async () => {
    publish(alice);
    const { router } = mount("/login");
    await screen.findByLabelText("Email");
    expect(database.onValue).not.toHaveBeenCalled();
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(alice);
      return { user: alice };
    });
    submit(alice.email);
    await screen.findByText("Home content");
    expect(
      screen.queryByRole("heading", { name: "My library" }),
    ).not.toBeInTheDocument();
    await act(() => router.navigate("/favorites"));
    await screen.findByRole("heading", { name: "My library" });
    expect(auth.signInWithEmailAndPassword).toHaveBeenCalledWith(
      firebase.account,
      alice.email,
      "example-only",
    );
    expect(database.onValue).toHaveBeenCalledWith(
      "users/a",
      expect.any(Function),
      expect.any(Function),
    );
    fireEvent.click(button("Sign out"));
    await screen.findByRole("heading", { name: "Favorites" });
    expect(listeners[0].stop).toHaveBeenCalledOnce();
  });

  it("requires credentials even when the restored identity has no email", async () => {
    publish({ uid: alice.uid, email: null });
    mount();
    await screen.findByLabelText("Email");
    expect(
      screen.queryByRole("button", { name: "Continue as saved account" }),
    ).not.toBeInTheDocument();
    expect(database.onValue).not.toHaveBeenCalled();
  });

  it("does not enter after a reset request or rejected login, then allows registration", async () => {
    publish(null);
    mount();
    fireEvent.click(
      await screen.findByRole("button", { name: "Forgot password?" }),
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: alice.email },
    });
    fireEvent.click(button("Reset password"));
    await screen.findByText(/check your inbox/);
    expect(auth.sendPasswordResetEmail).toHaveBeenCalledWith(
      firebase.account,
      alice.email,
    );
    fireEvent.click(button("Back to login"));
    auth.signInWithEmailAndPassword.mockRejectedValueOnce({
      code: "auth/invalid-credential",
    });
    submit(alice.email);
    await screen.findByText("Check your email and password.");
    expect(database.onValue).not.toHaveBeenCalled();
    fireEvent.click(button("Create account"));
    auth.createUserWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(alice);
      return { user: alice };
    });
    submit(alice.email, "Create account");
    await screen.findByText("Home content");
    expect(state().user).toEqual(alice);
  });

  it("does not activate on failed login and subscribes only after successful login", async () => {
    publish(alice);
    mount();
    await screen.findByLabelText("Email");
    auth.signInWithEmailAndPassword.mockRejectedValueOnce({
      code: "auth/invalid-credential",
    });
    submit(bob.email);
    await screen.findByText("Check your email and password.");
    expect(state().user).toBeNull();
    expect(database.onValue).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(bob);
      return { user: bob };
    });
    submit(bob.email);
    await screen.findByText("Home content");
    expect(state().user).toEqual(bob);
    expect(database.onValue).toHaveBeenCalledOnce();
    expect(database.onValue.mock.calls[0][0]).toBe("users/b");
  });
});

describe("guest isolation and saved links", () => {
  it("opens Home after a new login from a deep link", async () => {
    publish(null);
    const { router } = mount(deepLink);
    await screen.findByLabelText("Email");
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(alice);
      return { user: alice };
    });
    submit(alice.email);
    await screen.findByText("Home content");
    expect(
      router.state.location.pathname +
        router.state.location.search +
        router.state.location.hash,
    ).toBe("/");
    expect(state().user).toEqual(alice);
  });

  it("uses local stars and blocks cloud writes even with an authenticated Firebase client", async () => {
    publish(alice);
    const { router } = mount("/login");
    await screen.findByLabelText("Email");
    guest();
    await screen.findByText("Browse content");
    act(() => state().toggleFavorite(bubbleSort.id));
    expect(
      JSON.parse(localStorage.getItem("vae-favorites")!).state.favoriteIds,
    ).toEqual([bubbleSort.id]);
    await expect(state().saveCase(saved)).rejects.toThrow();
    await expect(state().removeCase("pair")).rejects.toThrow();
    expect(database.set).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
    publish(bob);
    expect(state().user).toBeNull();
    expect(database.onValue).not.toHaveBeenCalled();
    await act(async () => {
      await router.navigate("/login");
    });
    await screen.findByLabelText("Email");
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(bob);
      return { user: bob };
    });
    submit(bob.email);
    await screen.findByText("Home content");
    expect(state().favoriteIds).toEqual([]);
    publish(null);
    expect(state().favoriteIds).toEqual([bubbleSort.id]);
  });

  it("keeps the requested URL but shows a blank custom case for a guest", async () => {
    const { router } = mount(deepLink);
    await screen.findByText("Loading...");
    guest();
    publish(alice);
    expect(await screen.findByLabelText("Custom test case input")).toHaveValue(
      "",
    );
    expect(screen.getByText("Log in to save test cases")).toBeInTheDocument();
    expect(database.onValue).not.toHaveBeenCalled();
    expect(router.state.location).toMatchObject({
      search: "?case=pair",
      hash: "#custom-case",
    });
  });

  it("opens Home on login and loads a saved case after navigation", async () => {
    publish(alice);
    const { router } = mount(deepLink);
    await screen.findByLabelText("Email");
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(alice);
      return { user: alice };
    });
    submit(alice.email);
    await screen.findByText("Home content");
    await act(() => router.navigate(deepLink));
    expect(await screen.findByLabelText("Custom test case input")).toHaveValue(
      "",
    );
    deliverCase(listeners[0]);
    await waitFor(() =>
      expect(screen.getByLabelText("Custom test case input")).toHaveValue(
        saved.input,
      ),
    );
    expect(
      screen.getByLabelText("Custom test case expected output"),
    ).toHaveValue(saved.expected);
    expect(router.state.location).toMatchObject({
      pathname: "/algorithm/sorting/bubble-sort",
      search: "?case=pair",
      hash: "#custom-case",
    });
    publish(bob);
    expect(screen.getByLabelText("Custom test case input")).toHaveValue("");
    expect(state().cases).toEqual([]);
  });
});

describe("Firebase observer interleavings", () => {
  it("rejects a late login result after Firebase has already switched to another UID", async () => {
    publish(null);
    auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
      firebase.publish(bob);
      return { user: alice };
    });
    await expect(
      state().authenticate(alice.email, "unused", "login"),
    ).rejects.toThrow("Session changed");
    expect(state().user).toBeNull();
    expect(state().sessionUser).toEqual(bob);
    expect(database.onValue).not.toHaveBeenCalled();
  });

  it("drops a snapshot received between a currentUser change and the auth callback", async () => {
    publish(alice);
    await state().resume(alice.uid);
    firebase.account.currentUser = bob;
    deliverCase(listeners[0]);
    expect(state().cases).toEqual([]);
    firebase.deliver(bob);
    expect(state().user).toBeNull();
  });

  it("rejects a stale account choice before the replacement auth callback arrives", async () => {
    publish(alice);
    firebase.account.currentUser = bob;
    await expect(state().resume(alice.uid)).rejects.toThrow("Session changed");
    firebase.deliver(bob);
    firebase.deliver(alice);
    expect(state().sessionUser).toEqual(bob);
    expect(state().user).toBeNull();
    expect(database.onValue).not.toHaveBeenCalled();
  });

  it("ignores old callbacks and clears private data when a different account takes over", async () => {
    publish(alice);
    await state().resume(alice.uid);
    deliverCase(listeners[0]);
    expect(state().cases).toHaveLength(1);
    publish(bob);
    expect(listeners[0].stop).toHaveBeenCalledOnce();
    expect(state().user).toBeNull();
    expect(state().cases).toEqual([]);
    await state().resume(bob.uid);
    deliverCase(listeners[0]);
    listeners[0].fail();
    expect(state().cases).toEqual([]);
    expect(state().error).toBe("");
    await state().saveCase(saved);
    expect(database.set).toHaveBeenCalledWith("users/b/cases/new-id", saved);
  });

  it("discards a previous subscription after sign-out and re-entry with the same UID", async () => {
    publish(alice);
    await state().resume(alice.uid);
    const stale = listeners[0];
    publish(null);
    publish(alice);
    await state().resume(alice.uid);
    const active = listeners[1];
    active.next({ val: () => ({ favorites: { newer: true } }) });
    deliverCase(stale);
    stale.fail();
    expect(state().favoriteIds).toEqual(["newer"]);
    expect(state().cases).toEqual([]);
    expect(state().error).toBe("");
  });

  it("ignores a delayed write error after another user enters", async () => {
    publish(alice);
    await state().resume(alice.uid);
    let rejectWrite!: (reason: Error) => void;
    database.set.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectWrite = reject;
        }),
    );
    state().toggleFavorite(bubbleSort.id);
    await vi.waitFor(() => expect(database.set).toHaveBeenCalledOnce());
    publish(bob);
    await state().resume(bob.uid);
    await act(async () => {
      rejectWrite(new Error("old request"));
    });
    expect(state().error).toBe("");
  });

  it("does not sign out a replacement identity while the auth event is in flight", async () => {
    publish(alice);
    await state().resume(alice.uid);
    firebase.account.currentUser = bob;
    await expect(state().logout()).rejects.toThrow("Session changed");
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(firebase.account.currentUser).toBe(bob);
  });
});
it("opens Home when a guest logs in from Favorites", async () => {
  publish(null);
  const { router } = mount();
  await screen.findByRole("button", { name: "Continue as guest" });
  guest();
  await screen.findByText("Browse content");
  await act(() => router.navigate("/favorites"));
  await screen.findByRole("heading", { name: "Favorites" });
  fireEvent.click(screen.getByRole("link", { name: "Log in" }));
  await screen.findByLabelText("Email");
  auth.signInWithEmailAndPassword.mockImplementationOnce(async () => {
    firebase.publish(alice);
    return { user: alice };
  });
  submit(alice.email);
  await screen.findByText("Home content");
  expect(
    screen.queryByRole("heading", { name: "My library" }),
  ).not.toBeInTheDocument();
  await act(() => router.navigate("/favorites"));
  await screen.findByRole("heading", { name: "My library" });
});
