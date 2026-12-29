import { GITHUB_URL } from '@/constants/navigation';

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <span>Built by Tanmay Manjrekar</span>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
          GitHub
        </a>
      </div>
    </footer>
  );
}
