import { Link } from 'react-router-dom';
import { HeroVisualization, PageContainer } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { SIDEBAR_CATEGORIES } from '@/constants/algorithmMeta';
import { getAllAlgorithms } from '@/algorithms/registry';

export default function HomePage() {
  const algorithms = getAllAlgorithms();
  const categories = SIDEBAR_CATEGORIES.filter((item) => item.isAvailable);

  return (
    <>
      <div className="relative isolate [html.dark_&]:bg-linear-to-br [html.dark_&]:from-zinc-900 [html.dark_&]:via-zinc-800 [html.dark_&]:to-zinc-900">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 text-black/[0.035] [html.dark_&]:text-white/[0.01]"
          style={{
            backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <PageContainer className="grid items-center gap-8 py-10 lg:grid-cols-2 lg:py-16">
          <div className="space-y-5">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Algorithm Visualizer
            </h1>
            <p className="max-w-md leading-relaxed text-muted-foreground">
              Step through sorting, searching, graph and tree algorithms.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link to={ROUTES.algorithms}>Explore algorithms</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to={ROUTES.compare}>Compare algorithms</Link>
              </Button>
            </div>
          </div>
          <div className="min-w-0">
            <HeroVisualization />
          </div>
        </PageContainer>
      </div>

      <PageContainer className="border-t border-border py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Browse algorithms</h2>
          <span className="text-sm text-muted-foreground">
            {algorithms.length} algorithms · {categories.length} categories
          </span>
        </div>
        <div className="mt-6 grid gap-7 sm:grid-cols-2 xl:grid-cols-4">
          {categories.map(({ category, path, label }) => (
            <section key={category}>
              <h3 className="mb-2 font-medium">
                <Link to={path} className="hover:text-accent">{label}</Link>
              </h3>
              <ul>
                {algorithms.filter((item) => item.category === category).map((item) => (
                  <li key={item.id}>
                    <Link
                      className="block py-2 text-sm text-muted-foreground hover:text-accent hover:underline"
                      to={ROUTES.algorithmDetail(category, item.id)}
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </PageContainer>
    </>
  );
}
