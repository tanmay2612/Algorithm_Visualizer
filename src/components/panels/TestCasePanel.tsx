import { Link, useSearchParams } from 'react-router-dom';
import { useFavoritesStore } from '@/store/useFavoritesStore';
import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FlaskConical, Play, Wand2, XCircle } from 'lucide-react';
import type { AlgorithmDefinition } from '@/algorithms/shared/types';
import { arraysEqual, computeSortedResult, SORTING_TEST_CASES } from '@/algorithms/shared/testCases';
import { parseCustomArrayInput } from '@/algorithms/shared/parseCustomArrayInput';
import { Button, Input } from '@/components/ui';
import { cn } from '@/lib/cn';

interface TestCasePanelProps {
  algorithm: AlgorithmDefinition<number[]>;
  /** Sends a case's input into the existing visualization engine —
   *  this panel never runs its own copy of the algorithm for
   *  playback, only for the instant pass/fail check (see
   *  computeSortedResult's doc comment). */
  onVisualize: (input: number[]) => void;
}

interface RunResult {
  actual: number[];
  pass: boolean;
}

/**
 * Test Case Panel (Phase 10, Feature 1). Extends the existing
 * custom-array-input system (ArrayInputControls) rather than
 * replacing it — this panel only adds sample/edge cases with known
 * expected output and a Pass/Fail check, and a "Visualize" action
 * that hands a case's input to the same `onApply`-style callback
 * AlgorithmDetailPage already wires up for custom input.
 *
 * Only rendered for sorting algorithms (AlgorithmDetailPage decides
 * this), since "expected output" only has one unambiguous meaning
 * there — the fully sorted array — without needing per-algorithm
 * target values the way searching would.
 */
export function TestCasePanel(props: TestCasePanelProps) {
  const [params] = useSearchParams();
  const { user, cases } = useFavoritesStore();
  const selected = cases.find(item => item.id === params.get('case') && item.algorithm === props.algorithm.id);
  return <CaseEditor key={[user?.uid, props.algorithm.id, selected?.id].join(':')} {...props} selected={selected} />;
}

function CaseEditor({ algorithm, onVisualize, selected }: TestCasePanelProps & {
  selected?: { name: string; input: string; expected: string };
}) {
  const { user, saveCase } = useFavoritesStore();
  const [name, setName] = useState(selected?.name ?? '');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (selected?.input) document.getElementById('custom-case')?.scrollIntoView({ block: 'center' });
  }, [selected?.input]);

  async function saveCustom() {
    const input = parseCustomArrayInput(customInput);
    if (input.error || !input.values) {
      setCustomError(input.error || 'Enter an array.');
      return;
    }
    const expected = customExpected.trim() ? parseCustomArrayInput(customExpected) : null;
    if (expected && (expected.error || !expected.values)) {
      setCustomError(expected.error || 'Check your expected output.');
      return;
    }
    setSaving(true);
    setStatus('');
    setCustomError(null);
    try {
      await saveCase({
        algorithm: algorithm.id,
        name: name.trim() || algorithm.name + ' · ' + input.values.length + ' values',
        input: input.values.join(', '),
        expected: (expected?.values ?? [...input.values].sort((a, b) => a - b)).join(', '),
      });
      setStatus('Saved to your library.');
    } catch {
      setCustomError('Unable to save. Check your connection and try again.');
    } finally { setSaving(false); }
  }
  const [results, setResults] = useState<Record<string, RunResult>>({});
  const [customInput, setCustomInput] = useState(selected?.input ?? '');
  const [customExpected, setCustomExpected] = useState(selected?.expected ?? '');
  const [customError, setCustomError] = useState<string | null>(null);
  const [customResult, setCustomResult] = useState<RunResult | null>(null);

  function runCase(id: string, input: number[], expected: number[]) {
    const actual = computeSortedResult(algorithm, input);
    setResults((prev) => ({ ...prev, [id]: { actual, pass: arraysEqual(actual, expected) } }));
  }

  function runCustomCase() {
    const parsedInput = parseCustomArrayInput(customInput);
    if (parsedInput.error || !parsedInput.values) {
      setCustomError(parsedInput.error);
      setCustomResult(null);
      return;
    }

    let expected: number[];
    if (customExpected.trim().length === 0) {
      expected = [...parsedInput.values].sort((a, b) => a - b);
    } else {
      const parsedExpected = parseCustomArrayInput(customExpected);
      if (parsedExpected.error || !parsedExpected.values) {
        setCustomError(`Expected output: ${parsedExpected.error}`);
        setCustomResult(null);
        return;
      }
      expected = parsedExpected.values;
    }

    setCustomError(null);
    const actual = computeSortedResult(algorithm, parsedInput.values);
    setCustomResult({ actual, pass: arraysEqual(actual, expected) });
  }

  function handleCustomVisualize() {
    const parsed = parseCustomArrayInput(customInput);
    if (parsed.error || !parsed.values) {
      setCustomError(parsed.error);
      return;
    }
    onVisualize(parsed.values);
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <FlaskConical className="size-3.5" />
        Test Case Panel
      </div>

      <div className="flex flex-col gap-2">
        {SORTING_TEST_CASES.map((testCase) => {
          const result = results[testCase.id];
          return (
            <div
              key={testCase.id}
              className="flex flex-col gap-2 rounded-md border border-border bg-surface p-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{testCase.label}</span>
                  {result &&
                    (result.pass ? (
                      <span
                        className="flex items-center gap-1 font-medium"
                        style={{ color: 'var(--color-viz-sorted)' }}
                      >
                        <CheckCircle2 className="size-3.5" /> Pass
                      </span>
                    ) : (
                      <span
                        className="flex items-center gap-1 font-medium"
                        style={{ color: 'var(--color-viz-swap)' }}
                      >
                        <XCircle className="size-3.5" /> Fail
                      </span>
                    ))}
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  Input: [{testCase.input.join(', ')}] &nbsp;→&nbsp; Expected: [
                  {testCase.expected.join(', ')}]
                </span>
                {result && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Actual: [{result.actual.join(', ')}]
                  </span>
                )}
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => runCase(testCase.id, testCase.input, testCase.expected)}
                >
                  <Play className="size-3.5" />
                  Run
                </Button>
                <Button
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => onVisualize(testCase.input)}
                >
                  Visualize
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div id="custom-case" className="flex flex-col gap-1.5 border-t border-border pt-2.5">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Wand2 className="size-3.5" />
          Custom case
        </span>
        <div className="flex flex-col gap-1.5 sm:flex-row">
          <Input
            value={customInput}
            onChange={(e) => {
              setCustomInput(e.target.value); setStatus(''); setCustomResult(null);
              if (customError) setCustomError(null);
            }}
            placeholder="Input: 3,1,2"
            aria-label="Custom test case input"
            className={cn(
              'text-xs',
              customError && 'border-destructive focus-visible:ring-destructive',
            )}
          />
          <Input
            value={customExpected}
            onChange={(e) => { setCustomExpected(e.target.value); setStatus(''); setCustomResult(null); setCustomError(null); }}
            placeholder="Expected (optional): 1,2,3"
            aria-label="Custom test case expected output"
            className="text-xs"
          />
        </div>
        {user ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input className="max-w-xs text-xs" aria-label="Case name" placeholder="Case name (optional)"
              maxLength={60} value={name} onChange={e => { setName(e.target.value); setStatus(''); }} />
            <Button size="sm" variant="outline" disabled={saving || !!status} onClick={saveCustom}>
              {saving ? 'Saving…' : selected ? 'Save a copy' : 'Save case'}
            </Button>
            {status && <Link role="status" className="text-xs text-accent" to="/favorites">{status}</Link>}
          </div>
        ) : (
          <Link className="text-xs text-accent hover:underline" to="/login">Log in to save test cases</Link>
        )}
        {customError && (
          <p className="flex items-center gap-1.5 text-xs text-destructive">
            <AlertCircle className="size-3.5 shrink-0" />
            {customError}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={runCustomCase}>
            <Play className="size-3.5" />
            Run
          </Button>
          <Button size="sm" className="h-7 px-2 text-xs" onClick={handleCustomVisualize}>
            Visualize
          </Button>
          {customResult && (
            <span
              className="flex items-center gap-1 font-mono text-xs font-medium"
              style={{
                color: customResult.pass ? 'var(--color-viz-sorted)' : 'var(--color-viz-swap)',
              }}
            >
              {customResult.pass ? (
                <CheckCircle2 className="size-3.5" />
              ) : (
                <XCircle className="size-3.5" />
              )}
              {customResult.pass ? 'Pass' : 'Fail'} — Actual: [{customResult.actual.join(', ')}]
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
