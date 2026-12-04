import { useEffect, useState } from "preact/hooks";
import {
  filterExamples,
  GOALS,
  TECHNOLOGIES,
  type ExampleGoal,
  type ExampleTechnology,
} from "../../data/examples";
import { trackEvent } from "../../utils/analytics";

type ExampleFilters = {
  query: string;
  technology: ExampleTechnology;
  goal: ExampleGoal;
};

const defaultFilters: ExampleFilters = { query: "", technology: "All", goal: "all" };

function readListFilters(): ExampleFilters {
  if (typeof window === "undefined") return defaultFilters;
  const params = new URLSearchParams(window.location.search);
  const technology = params.get("technology")?.toLowerCase();
  const goal = params.get("goal");
  return {
    query: params.get("q") ?? "",
    technology: TECHNOLOGIES.find((value) => value.toLowerCase() === technology) ?? defaultFilters.technology,
    goal: GOALS.find((option) => option.value === goal)?.value ?? defaultFilters.goal,
  };
}

export function useExampleSearch({ persistInUrl = false, initialTechnology = "All" }: {
  persistInUrl?: boolean;
  initialTechnology?: ExampleTechnology;
} = {}) {
  const [filters, setFilters] = useState(() => persistInUrl ? readListFilters() : { ...defaultFilters, technology: initialTechnology });

  useEffect(() => {
    if (!persistInUrl) return;
    const restore = () => setFilters(readListFilters());
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [persistInUrl]);

  function update(next: ExampleFilters) {
    setFilters(next);
    if (!persistInUrl) return;

    const url = new URL(window.location.href);
    if (next.query) url.searchParams.set("q", next.query);
    else url.searchParams.delete("q");
    if (next.technology !== "All") url.searchParams.set("technology", next.technology.toLowerCase());
    else url.searchParams.delete("technology");
    if (next.goal !== "all") url.searchParams.set("goal", next.goal);
    else url.searchParams.delete("goal");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }

  return {
    ...filters,
    setQuery: (query: string) => update({ ...filters, query }),
    setTechnology: (technology: ExampleTechnology) => update({ ...filters, technology }),
    setGoal: (goal: ExampleGoal) => update({ ...filters, goal }),
    results: filterExamples(filters.query, filters.technology, filters.goal),
    reset: () => update(defaultFilters),
  };
}

export function ExampleSearch({
  search,
  compact = false,
}: {
  search: ReturnType<typeof useExampleSearch>;
  compact?: boolean;
}) {
  const [interactive, setInteractive] = useState(false);
  useEffect(() => setInteractive(true), []);
  const enabled = compact || interactive;

  function chooseGoal(value: ExampleGoal) {
    search.setGoal(value);
    trackEvent("examples_filter_used", { filter: "goal", value });
  }
  return (
    <div
      class={`examples-filters ${compact ? "examples-filters--compact" : ""}`}
    >
      <label class="examples-search">
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
        <span class="sr-only">Search examples</span>
        <input
          type="search"
          disabled={!enabled}
          value={search.query}
          placeholder="Search by task, package or technology…"
          onInput={(event) => search.setQuery(event.currentTarget.value)}
        />
      </label>
      <fieldset class="examples-filter-row">
        <legend class="sr-only">Technology</legend>
        {TECHNOLOGIES.map((value) => (
          <button
            key={value}
            type="button"
            disabled={!enabled}
            aria-pressed={search.technology === value}
            onClick={() => {
              search.setTechnology(value);
              trackEvent("examples_filter_used", {
                filter: "technology",
                value,
              });
            }}
          >
            {value}
          </button>
        ))}
      </fieldset>
      {compact && <fieldset class="examples-filter-row gallery-goals">
        <legend class="sr-only">Goal</legend>
        {GOALS.map(({ value, label }) => <button key={value} type="button" aria-pressed={search.goal === value}
          onClick={() => chooseGoal(value)}>{label}</button>)}
      </fieldset>}
      <div class="examples-filter-bottom">
        {!compact && <label class="examples-goal">
          Goal
          <select
            disabled={!enabled}
            value={search.goal}
            onChange={(event) => chooseGoal(event.currentTarget.value as ExampleGoal)}
          >
            {GOALS.map((goal) => (
              <option key={goal.value} value={goal.value}>
                {goal.label}
              </option>
            ))}
          </select>
        </label>}
        <span class="examples-result-count" role="status">
          {search.results.length}{" "}
          {search.results.length === 1 ? "example" : "examples"}
        </span>
        {(search.query ||
          search.technology !== "All" ||
          search.goal !== "all") && (
          <button class="examples-clear" type="button" onClick={search.reset}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
