import type { Language, PlaygroundState } from "../utils/playground.ts";

interface SnippetSection {
  heading: string;
  body: string;
}

interface SnippetFaq {
  question: string;
  answer: string;
}

export interface Snippet {
  title: string;
  description: string;
  code: string;
  language: Language;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  keywords?: string[];
  longDescription?: string;
  howItWorks?: SnippetSection[];
  commonMistakes?: string[];
  whenToUse?: string;
  faq?: SnippetFaq[];
  playground?: PlaygroundState;
  tags?: string[];
  tryThis?: string;
  expectedResult?: string;
  environment?: string;
  featured?: boolean;
  goal?: "solve" | "explore" | "build";
}

export interface SnippetCategory {
  name: string;
  snippets: Snippet[];
}
