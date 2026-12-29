# Algorithm Visualizer

[Open the visualizer](https://algorithmvisualizer-live.vercel.app/) · [Browse algorithms](https://algorithmvisualizer-live.vercel.app/algorithms) · [Compare sorts](https://algorithmvisualizer-live.vercel.app/compare) · [Interview practice](https://algorithmvisualizer-live.vercel.app/interview)

Trace 14 algorithms in the browser. Pause a run to see the current pseudocode line, inspect the values that changed, or step backward to revisit a decision.

## Personal library

[Log in or create an account](https://algorithmvisualizer-live.vercel.app/login) with an email and password. Use **Forgot password?** to request a reset link. Browsing, playback and guest stars are available without an account. Guest stars stay in the current browser and are separate from your account.

- Star an algorithm to add it to **Favorites**. Sign in with the same account on another device to see the same library.
- On a sorting page, enter a custom input, optionally add an expected output and name, then choose **Save case**. A blank expected output uses the sorted input.
- In **My library**, choose **Open case** to run or visualize a saved example. Edit the input and choose **Save a copy** to keep both versions. **Delete** removes the saved case across devices.

## Try it with Bubble Sort

1. Open [Bubble Sort](https://algorithmvisualizer-live.vercel.app/algorithm/sorting/bubble-sort) and scroll to the test cases.
2. Choose **Visualize** beside **Already sorted**. Step through the comparisons. The bars stay in place because no pair needs swapping.
3. Repeat with **Reverse** and compare the number of steps. Use **Run** to check the output against the expected result without watching the whole trace.

For a side-by-side comparison, open **Compare** and run two or three supported sorts on the same input. The shared controls keep their timelines together.

## Algorithm library

| Category | Algorithms |
| --- | --- |
| [Sorting](https://algorithmvisualizer-live.vercel.app/algorithms/sorting) | Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort |
| [Searching](https://algorithmvisualizer-live.vercel.app/algorithms/searching) | Linear Search, Binary Search |
| [Graphs](https://algorithmvisualizer-live.vercel.app/algorithms/graphs) | Breadth-First Search, Depth-First Search, Dijkstra’s Algorithm |
| [Trees](https://algorithmvisualizer-live.vercel.app/algorithms/trees) | BST Insert, BST Delete, In-Order Traversal |

Interview practice includes Two Sum, Maximum Subarray (Kadane’s Algorithm), Valid Parentheses, and Best Time to Buy and Sell Stock.

## Playback

| Key | Action |
| --- | --- |
| Space | Play or pause |
| ← / → | Step backward or forward |
| R | Return to the start |
| End | Jump to the final step |
| Esc | Pause |

Use the speed selector to slow down a run or drag the timeline to a specific step. For array algorithms, try custom values or presets such as nearly sorted and duplicate-heavy inputs.

## Run locally

Use Node.js 22.12+ and npm.

```sh
git clone https://github.com/tanmay2612/Algorithm_Visualizer.git
cd Algorithm_Visualizer
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173).

| Command | Purpose |
| --- | --- |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Rerun tests during development |
| `npm run lint` | Check the source with ESLint |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run preview` | Serve the production build locally |

On Vercel, use `npm run build` and publish `dist/`. The rewrite in [vercel.json](./vercel.json) sends requests for client-side routes to the app so a shared algorithm link works on a fresh visit.

## Firebase setup for a separate deployment

The account store loads the Firebase web SDK from Google's CDN. The hosted app uses Firebase Authentication and Realtime Database. For a fork, create your own Firebase project, enable Email/Password sign-in, create a locked Realtime Database, then register your web app. Replace the public client configuration in [useFavoritesStore.ts](./src/store/useFavoritesStore.ts) with your project's web configuration. Keep service-account credentials out of the browser.

Publish [database.rules.json](./database.rules.json) under Realtime Database → Rules. The app subscribes to the signed-in user's own record under `users/{uid}`. Stars are stored under `favorites/{algorithmId}` and sorting examples under `cases/{caseId}`. The rules deny anonymous access and cross-account reads and writes. Deploying the frontend does not publish database rules.

## How playback works

Each algorithm is a TypeScript generator that yields steps. The engine caches those steps, and an adapter turns the trace up to the current position into an array, graph, or tree scene. Rewinding moves the playback position without requiring each algorithm to implement undo.

| Source | Responsibility |
| --- | --- |
| [Algorithms](./src/algorithms) | Generators, pseudocode and complexity metadata |
| [Playback engine](./src/engine/AlgorithmEngine.ts) | Step history, timing and timeline jumps |
| [Adapters](./src/engine/adapters) | Convert algorithm steps into renderable scenes |
| [Visualizations](./src/components/visualization) | Render arrays, graphs and trees |
| [Pages](./src/pages) | Library, comparison and interview views |

The app uses React 19, TypeScript, Vite, React Router, Tailwind CSS, Framer Motion and Zustand.

<details>
<summary>Earlier interface screenshots</summary>

![Algorithm Visualizer screenshot 1](https://github.com/user-attachments/assets/3ed2bdf3-8df0-49a9-8609-6c1ce81e666a)

![Algorithm Visualizer screenshot 2](https://github.com/user-attachments/assets/769f1b94-d415-4bcc-bcdc-77103aa1e38c)

![Algorithm Visualizer screenshot 3](https://github.com/user-attachments/assets/4a56b5f4-6e87-4b7d-8c73-bc43fff62ec2)

![Algorithm Visualizer screenshot 4](https://github.com/user-attachments/assets/2fa4eda4-3151-4d73-97d1-7c353ca1394a)

![Algorithm Visualizer screenshot 5](https://github.com/user-attachments/assets/1f5e0806-3776-4be1-ab0b-ae4ba21950c9)

![Algorithm Visualizer screenshot 6](https://github.com/user-attachments/assets/6e3c3519-9168-4343-854f-a31779a9533b)

![Algorithm Visualizer screenshot 7](https://github.com/user-attachments/assets/8165b5ef-06fb-4270-a116-437f5a15202c)

</details>

Built by [Tanmay Manjrekar](https://github.com/tanmay2612).
