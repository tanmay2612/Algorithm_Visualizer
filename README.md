# Algorithm Visualizer

An interactive browser app for learning data structures and algorithms one step at a time. Follow a sort, search, graph traversal, or tree operation with synchronized pseudocode, variable values, and plain-English explanations. Use your own inputs, compare sorting algorithms side by side, or work through classic interview problems.

Built as a final-year project with React and TypeScript.

[Try the live demo](https://dsa-visualizer-six-rose.vercel.app/)

## Features

- **Step through an algorithm.** Play, pause, go forward or backward, reset, adjust playback speed, or drag the Execution Timeline to a specific step.
- **See what changes at each step.** The visualization, pseudocode highlight, variable values, and explanation update together.
- **Experiment with inputs.** Enter your own array or generate random, nearly sorted, reverse-sorted, or duplicate-heavy data.
- **Check sorting edge cases.** Use **Run** in the Test Case Panel to compare the output with the expected result, or choose **Visualize** to follow the execution. Cases include sorted and reverse-sorted inputs, duplicates, and negative values.
- **Compare sorting algorithms.** Run two or three supported sorts on the same input with shared playback controls and live comparison, swap, and step counts.
- **Practice interview problems.** Read the problem statement and a worked example, then step through the solution with the same playback controls.

The app also supports favorites, keyboard shortcuts, dark mode, and mobile layouts. Route and visualization error boundaries isolate rendering failures.

## Supported algorithms

| Category | Algorithms |
| --- | --- |
| Sorting | Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort |
| Searching | Linear Search, Binary Search |
| Graphs | Breadth-First Search (BFS), Depth-First Search (DFS), Dijkstra’s Algorithm |
| Trees | BST Insert, BST Delete, In-Order Traversal |

### Interview problems

| Problem | Difficulty | Topics |
| --- | --- | --- |
| Two Sum | Beginner | Array, Hash Map |
| Maximum Subarray (Kadane’s Algorithm) | Intermediate | Array, Dynamic Programming |
| Valid Parentheses | Beginner | Stack, String |
| Best Time to Buy and Sell Stock | Beginner | Array, Greedy, Dynamic Programming |

## Screenshots

![Algorithm Visualizer screenshot 1](https://github.com/user-attachments/assets/3ed2bdf3-8df0-49a9-8609-6c1ce81e666a)
![Algorithm Visualizer screenshot 2](https://github.com/user-attachments/assets/769f1b94-d415-4bcc-bcdc-77103aa1e38c)

<details>
<summary>View five more screenshots</summary>

![Algorithm Visualizer screenshot 3](https://github.com/user-attachments/assets/4a56b5f4-6e87-4b7d-8c73-bc43fff62ec2)
![Algorithm Visualizer screenshot 4](https://github.com/user-attachments/assets/2fa4eda4-3151-4d73-97d1-7c353ca1394a)
![Algorithm Visualizer screenshot 5](https://github.com/user-attachments/assets/1f5e0806-3776-4be1-ab0b-ae4ba21950c9)
![Algorithm Visualizer screenshot 6](https://github.com/user-attachments/assets/6e3c3519-9168-4343-854f-a31779a9533b)
![Algorithm Visualizer screenshot 7](https://github.com/user-attachments/assets/8165b5ef-06fb-4270-a116-437f5a15202c)

</details>

## Run locally

```bash
git clone https://github.com/tanmay2612/DSA-Visualizer.git
cd DSA-Visualizer
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run the Vitest suite |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types without emitting files |

For Vercel deployment, use `npm run build` as the build command and `dist` as the output directory.

## Architecture

Each algorithm’s `run()` generator yields plain-data `AlgorithmStep` objects. The engine caches those steps and manages playback, including backward stepping and timeline jumps. Adapters turn the steps into scenes for arrays, graphs, and trees, so each visualization can use the same engine.

```mermaid
flowchart TD
    A["Algorithm registry"] --> B["Trace generator"]
    B --> C["Playback engine"]
    C --> D["Visualization adapters"]
    D --> E["Array canvas"]
    D --> F["Graph canvas"]
    D --> G["Tree canvas"]
```

| Path | Responsibility |
| --- | --- |
| `src/algorithms/` | Definitions, complexity metadata, pseudocode, and trace generators |
| `src/algorithms/interview/` | Interview problem statements, worked examples, and solution traces |
| `src/engine/AlgorithmEngine.ts` | Cached steps, playback state, and `jumpToStep` |
| `src/engine/adapters/` | Scene state derived from algorithm steps |
| `src/components/visualization/` | Array, graph, and tree rendering |
| `src/pages/` | Algorithm library, comparison view, and interview problem pages |

## Tech stack

React 19, TypeScript in strict mode, Vite 7, Tailwind CSS v4, React Router v7 with lazy-loaded routes, Framer Motion, and Zustand for persisted theme and favorites. The UI uses Radix primitives, a shadcn/ui-style component layer, and Lucide React icons. Tests use Vitest and Testing Library.

## Testing

The documented suite contains **181 tests across 10 files**. It covers playback and timeline boundaries, all six sorting and both searching algorithms, BST insert and delete invariants, array visualization state, custom input parsing, interview examples, test case evaluation, and identical inputs across comparison lanes.

## Future improvements

- Add Move Zeroes and Longest Common Prefix to Interview Problem Mode.
- Adapt the comparison timeline for the recursive traces of Merge Sort and Quick Sort.
- Give Valid Parentheses a stack visualization that shows pushes and pops.
