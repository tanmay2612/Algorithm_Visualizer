import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/common';
import { ROUTES } from '@/constants/routes';
import { GITHUB_URL } from '@/constants/navigation';

export default function AboutPage() {
  return (
    <PageContainer className="py-10">
      <article className="mx-auto max-w-2xl space-y-6 leading-relaxed text-muted-foreground">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">About Algorithm Visualizer</h1>
        <p>
          I’m Tanmay Manjrekar, a computer science student at Medi-Caps University, Indore.
          I built this project to make it easier to trace an algorithm by hand and check
          what happens at each step.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Try a sorted array</h2>
        <p>
          Open <Link className="text-accent hover:underline" to={ROUTES.algorithmDetail('sorting', 'bubble-sort')}>Bubble Sort</Link>
          {' '}and visualize the “Already sorted” test case. The bars stay still, but the
          comparison count climbs. After one pass with no swaps, the algorithm can stop.
          Try the reverse case and watch what changes.
        </p>
        <h2 className="text-xl font-semibold text-foreground">How stepping backward works</h2>
        <p>
          A swap is easy to animate. Going back one step gets trickier when a graph
          traversal has already visited several nodes. I wanted the same controls to work
          for both.
        </p>
        <p>
          Each algorithm runs as a TypeScript generator and yields a sequence of steps.
          The playback engine caches them. Moving the timeline changes which steps the
          visualization reads, so each algorithm can describe what happens going forward
          without implementing its own undo logic.
        </p>
        <a className="inline-block text-accent hover:underline" href={GITHUB_URL}>
          View the source on GitHub
        </a>
      </article>
    </PageContainer>
  );
}
