import type { Snippet, SnippetCategory } from "./snippet-types.ts";

type Guide = Snippet & Required<Pick<Snippet,
  "longDescription" | "howItWorks" | "commonMistakes" | "whenToUse" | "faq" | "tryThis" | "expectedResult"
>>;

const javascriptExamples: Guide[] = [
  {
    slug: "sort-array-of-objects",
    title: "Sort an array of objects by property",
    description: "Order products by numeric price while keeping the original array.",
    seoTitle: "Sort an Array of Objects by Property in JavaScript",
    seoDescription: "Sort JavaScript objects by price with a numeric comparator and toSorted(). See how to reverse the order and keep the original array intact.",
    language: "javascript",
    tags: ["Arrays", "Objects", "Sorting"],
    goal: "solve",
    longDescription: "Sorting an array of products starts with deciding which property determines the order. This example sorts by numeric price and prints both the sorted and original names, so you can see which array changed.",
    howItWorks: [
      { heading: "Compare the prices", body: "Subtract b.price from a.price. A negative result places a before b, while zero keeps the two products in their original relative order." },
      { heading: "Keep the input array", body: "toSorted() returns a new array. Both arrays still contain references to the same product objects." },
    ],
    commonMistakes: ["Omitting the comparator makes JavaScript sort by string conversion.", "Calling sort() directly changes the input array."],
    whenToUse: "Use this pattern for ordered table rows, ranked search results, or price filters when another part of the program still needs the input order.",
    faq: [
      { question: "How do I sort objects by a string property?", answer: "Call a.name.localeCompare(b.name) in the comparator. Pass an explicit locale when the interface has a defined language." },
      { question: "How do I sort from highest price to lowest?", answer: "Return b.price - a.price from the comparator." },
    ],
    tryThis: "Reverse the subtraction in the comparator, then add a product with the same price as Pen to see how ties are handled.",
    expectedResult: "The first line prints Notebook, Pen, Backpack in ascending price order. The second prints the original order, Backpack, Pen, Notebook.",
    code: `const products = [
  { name: "Backpack", price: 40 },
  { name: "Pen", price: 8 },
  { name: "Notebook", price: 5 },
];

const byPrice = products.toSorted((a, b) => a.price - b.price);
console.log(byPrice.map(product => product.name).join(", "));
console.log(products.map(product => product.name).join(", "));`,
  },
  {
    slug: "remove-duplicates-from-array",
    title: "Remove duplicate values from an array",
    description: "Deduplicate strings case-insensitively while keeping their first spelling.",
    seoTitle: "Remove Duplicate Strings from a JavaScript Array",
    seoDescription: "Remove repeated strings from a JavaScript array while honoring the first spelling. Use a Set to find case-insensitive matches and preserve order.",
    language: "javascript",
    tags: ["Arrays", "Set", "Data"],
    goal: "solve",
    longDescription: "Practical deduplication often needs a rule for deciding when two values represent the same thing. This example treats red and RED as the same label, but keeps the first spelling intact so the result can still be displayed to the user.",
    howItWorks: [
      { heading: "Make a case-insensitive key", body: "Filter visits the labels from left to right. For each label, use its lowercase spelling as a lookup key in the Set." },
      { heading: "Keep the original label", body: "When the key is new, record it and keep the current item. A later match is discarded even if the capitalization differs." },
    ],
    commonMistakes: ["Expecting a Set of the original values to treat red and RED as the same string.", "Returning the normalized keys when you still need the spelling the user entered."],
    whenToUse: "Use this for unique tags or labels when case is unimportant for identification and the displayed order should follow the original data.",
    faq: [
      { question: "What if I want case-sensitive deduplication?", answer: "Use the original label as the key, or create a Set from the values directly and spread it back into an array." },
      { question: "Can I ignore extra spaces too?", answer: "Call trim() before changing case if leading and trailing whitespace should not affect a match." },
    ],
    tryThis: "Move RED before red and rerun. The first spelling now appears in uppercase while the total stays the same.",
    expectedResult: "The console prints red, blue, green. The uppercase RED and the repeated blue are removed.",
    code: `const colors = ["red", "blue", "RED", "green", "blue"];
const seen = new Set();

const uniqueColors = colors.filter(color => {
  const key = color.toLowerCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

console.log(uniqueColors.join(", "));`,
  },
  {
    slug: "format-date",
    title: "Format a date with Intl.DateTimeFormat",
    description: "Display a timestamp with readable month, day and year values.",
    seoTitle: "Format a Date in JavaScript with Intl.DateTimeFormat",
    seoDescription: "Format a JavaScript Date without a library. Try an explicit locale and time zone, then change the options to show a short or long date.",
    language: "javascript",
    tags: ["Dates", "Intl", "Formatting"],
    goal: "solve",
    longDescription: "A timestamp represents an instant. To show it to a reader, choose a locale and decide what time zone's calendar day they should see. This example uses a fixed timestamp and UTC to keep the result consistent.",
    howItWorks: [
      { heading: "Construct the date from an ISO timestamp", body: "The trailing Z identifies a UTC timestamp, so parsing it yields the same instant regardless of the browser's local time zone." },
      { heading: "Choose the format", body: "The formatter uses US English with a spelled-out month. Its UTC option ensures the calendar day stays fixed across browsers in different time zones." },
    ],
    commonMistakes: ["Parsing ambiguous strings such as 01/02/2025.", "Leaving the time zone implicit when a date must be consistent across regions."],
    whenToUse: "Use Intl.DateTimeFormat for readable dates in a timeline, order history, event invitation, or any interface with more than one locale.",
    faq: [
      { question: "How do I show the viewer's local date?", answer: "Omit timeZone to use the browser's default zone. The displayed day can differ from the UTC day around midnight." },
      { question: "Can I reuse a formatter?", answer: "Yes. Create it once for a given locale and set of options, then format each date with the same instance." },
    ],
    tryThis: "Change the locale to en-GB, then switch month from long to short and compare the displayed date.",
    expectedResult: "The console prints January 15, 2025, regardless of the time zone selected on your device.",
    code: `const date = new Date("2025-01-15T00:30:00Z");
const formatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

console.log(formatter.format(date));`,
  },
  {
    slug: "fetch-async-await",
    title: "Fetch JSON with async and await",
    description: "Request JSON, check the status, and read the response body.",
    seoTitle: "Fetch API with Async and Await in JavaScript",
    seoDescription: "Use fetch with async and await to read a JSON response in JavaScript. Check response.ok and handle request or parsing errors in a runnable example.",
    language: "javascript",
    tags: ["Fetch", "Async", "JSON"],
    goal: "solve",
    longDescription: "Fetching JSON takes two asynchronous steps. First await the response, then await the parsed body. This example calls the real Fetch API with a data URL containing sample JSON, so it runs without relying on a third-party service.",
    howItWorks: [
      { heading: "Check the response status", body: "fetch() returns a Response even for HTTP statuses like 404. Check response.ok before treating the body as a success result." },
      { heading: "Parse the JSON", body: "response.json() reads the body and parses it. Catch failures from both the request and parsing steps in the same try block." },
    ],
    commonMistakes: ["Forgetting to await response.json() and trying to access a property on a Promise.", "Assuming an HTTP error status automatically rejects fetch()."],
    whenToUse: "Use this structure when loading JSON from a same-origin endpoint or a service that explicitly allows requests from your site.",
    faq: [
      { question: "Why does the demo use a data URL?", answer: "It gives fetch() a small, repeatable response. To request a real API, replace the URL with one you have permission to call." },
      { question: "Can I read the response body twice?", answer: "A response body is normally consumed once. Clone the response before reading it if two consumers genuinely need it." },
    ],
    tryThis: "Replace the product name with Pencil. Then replace the JSON text with invalid JSON to see the error handler run.",
    expectedResult: "The console prints Loaded: Notebook after the data URL has been fetched and its JSON body parsed.",
    code: `const product = '{"name":"Notebook","price":5}';
const url = "data:application/json," + encodeURIComponent(product);

async function loadProduct() {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const item = await response.json();
    console.log("Loaded:", item.name);
  } catch (error) {
    console.log("Could not read the product:", error.message);
  }
}

void loadProduct();`,
  },
  {
    slug: "deep-compare-objects",
    title: "Deep compare plain JavaScript objects",
    description: "Compare nested arrays and object properties by value.",
    seoTitle: "Deep Compare Objects in JavaScript by Value",
    seoDescription: "Compare nested JavaScript objects and arrays without relying on key order. Run a recursive equality helper for acyclic JSON-like values.",
    language: "javascript",
    tags: ["Objects", "Arrays", "Comparison"],
    goal: "solve",
    longDescription: "Two objects can contain the same values and still be different references. This helper checks the data inside acyclic, JSON-like objects. It treats array order as meaningful and accepts object keys in any insertion order.",
    howItWorks: [
      { heading: "Handle values and container types", body: "Object.is checks primitives and identical references. If both values are arrays, compare their lengths and compare each item at the same index." },
      { heading: "Match keys, then values", body: "For plain objects, count their own enumerable string keys, check that every key exists on both sides, and compare the corresponding values recursively." },
    ],
    commonMistakes: ["Comparing JSON strings when object property order may differ.", "Passing cyclic, sparse, or specialized values like Maps or Dates to a helper written for JSON-like data."],
    whenToUse: "Use this for small request bodies or nested settings with a known data shape. For other value types, decide what equality should mean before choosing a helper.",
    faq: [
      { question: "Why does === fail for two objects with the same values?", answer: "For objects, === checks whether the references point to the same instance. Two separately created objects have separate identities." },
      { question: "Does equality depend on array order?", answer: "Yes, each item is compared at its index. If order is unimportant for your data, define how duplicates and ordering should be handled first." },
    ],
    tryThis: "Reorder the two keys in matching, then change one of its nested tags. Run after each edit and compare the results.",
    expectedResult: "The console prints true for two records with the same contents in different key order, then false for the record with a different tag.",
    code: `function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => deepEqual(item, b[index]));
  }

  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
}

const original = { id: 1, tags: ["new", "sale"] };
const matching = { tags: ["new", "sale"], id: 1 };
const changed = { id: 1, tags: ["new", "featured"] };

console.log(deepEqual(original, matching));
console.log(deepEqual(original, changed));`,
  },
  {
    slug: "array-flat-flatmap",
    title: "Flatten arrays with flat and flatMap",
    description: "Flatten nested lists or map each item to zero or more results.",
    seoTitle: "JavaScript Array flat() and flatMap() Examples",
    seoDescription: "Flatten nested JavaScript arrays with flat(), or use flatMap() to extract names across lists. Compare flattening depth and see when each method fits.",
    language: "javascript",
    tags: ["Arrays", "Data", "Transformation"],
    goal: "solve",
    longDescription: "Arrays from APIs often group values by page, category, or team. flat() joins levels of existing nested arrays. flatMap() first maps each item to a value or list, then flattens one level of results.",
    howItWorks: [
      { heading: "Set the flattening depth", body: "flat(2) removes up to two levels of nested arrays. Without a depth argument, it removes one." },
      { heading: "Extract values from each team", body: "The flatMap callback returns each team's member names. The method then concatenates those arrays into one list." },
    ],
    commonMistakes: ["Expecting flatMap() to flatten arbitrarily deep nested arrays.", "Using flat() directly on objects when the arrays live inside a property."],
    whenToUse: "Choose flat for nested arrays you already have. Choose flatMap when each input item must be transformed before flattening.",
    faq: [
      { question: "How can flatMap skip an item?", answer: "Return an empty array from the callback for that item." },
      { question: "Does flat change the source array?", answer: "No. It builds a new array and keeps references to object values it copies." },
    ],
    tryThis: "Change flat(2) to flat() and log the array directly to see the nesting. Then add a third team with no members.",
    expectedResult: "The flattened values are 1, 2, 3, 4. The second line contains the member names Ada, Lin, Sam.",
    code: `const nested = [1, [2, [3, 4]]];
console.log(nested.flat(2).join(", "));

const teams = [
  { project: "Website", members: ["Ada", "Lin"] },
  { project: "API", members: ["Sam"] },
];

console.log(teams.flatMap(team => team.members).join(", "));`,
  },
  {
    slug: "string-to-number",
    title: "Convert a string to a number",
    description: "Compare whole-string conversion with parsing an integer prefix.",
    seoTitle: "Convert a String to a Number in JavaScript",
    seoDescription: "Convert numeric text with Number() or parse an integer with parseInt(). Try valid text, partial numbers and blank input in a live JavaScript example.",
    language: "javascript",
    tags: ["Numbers", "Strings", "Validation"],
    goal: "solve",
    longDescription: "Input values arrive as strings. Use Number() when the whole string must represent a number, and parseInt() when an integer prefix is explicitly part of your input format.",
    howItWorks: [
      { heading: "Require a complete finite number", body: "Trim the text and reject blank input first, then check the converted value with Number.isFinite(). This rejects invalid text and Infinity." },
      { heading: "Read a decimal integer prefix", body: "parseInt(text, 10) reads an optional sign and base-10 digits until it encounters a different character. It stops at a decimal point." },
    ],
    commonMistakes: ["Using Number() on a blank string without checking it first. It returns 0.", "Using parseInt to test whether an entire string is numeric. It can accept a prefix."],
    whenToUse: "Use whole-string conversion for ordinary form inputs. For localized currency or grouped numbers, define and validate the accepted format separately.",
    faq: [
      { question: "How do I check for NaN?", answer: "Use Number.isNaN(value) after conversion, or Number.isFinite(value) if Infinity should be rejected too." },
      { question: "Does parseInt round a decimal?", answer: "No. It stops when it reaches the decimal point. For rounding a numeric value, use the appropriate Math function." },
    ],
    tryThis: "Try an empty string, Infinity and a negative decimal with readNumber. Then compare Number and parseInt on 42px.",
    expectedResult: "The console prints 42.5, then 42 from the integer prefix of 42px, then Invalid number for the full-string conversion of 42px.",
    code: `function readNumber(text) {
  const trimmed = text.trim();
  if (trimmed === "") return "Invalid number";

  const value = Number(trimmed);
  return Number.isFinite(value) ? value : "Invalid number";
}

console.log(readNumber(" 42.5 "));
console.log(parseInt("42px", 10));
console.log(readNumber("42px"));`,
  },
  {
    slug: "regex-email-validation",
    title: "Check a basic email format with a regex",
    description: "Catch obvious typos while accepting common address formats.",
    seoTitle: "Basic Email Validation with JavaScript Regex",
    seoDescription: "Check common email address formats with a small JavaScript regex. Test valid and mistyped examples and learn what a format check can verify.",
    language: "javascript",
    tags: ["Regex", "Forms", "Validation"],
    goal: "solve",
    longDescription: "A small regular expression can give immediate feedback for obvious mistakes in an email field. This pattern looks for a local part, one at sign, and a domain with a dot. It provides a basic format check designed for a form field.",
    howItWorks: [
      { heading: "Match the full input", body: "The start and end anchors require the expression to cover the whole string. The character classes disallow spaces and extra at signs." },
      { heading: "Handle typing and pasting", body: "trim() removes whitespace around the input before testing. Spaces inside the address still fail the pattern." },
    ],
    commonMistakes: ["Rejecting plus signs, which are commonly used for mailbox tags.", "Treating a successful format check as proof that the user can receive mail."],
    whenToUse: "Use a basic check to catch simple mistakes before submission. Confirm ownership with an email verification step when the application depends on it.",
    faq: [
      { question: "Can a regex confirm an email address exists?", answer: "A format check only examines the text. You can confirm that someone can receive mail at the address by sending a verification message." },
      { question: "Can I use an HTML email input instead?", answer: "Yes. For an HTML form, start with input type=email and choose additional rules only when the application needs them." },
    ],
    tryThis: "Try an address with a plus tag, an address with an internal space, and one with no dot after the at sign.",
    expectedResult: "The address with a plus tag passes and prints true. The address with an internal space prints false.",
    code: `const basicEmail = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

function looksLikeEmail(value) {
  return basicEmail.test(value.trim());
}

console.log(looksLikeEmail("ada+notes@example.com"));
console.log(looksLikeEmail("ada notes@example.com"));`,
  },
  {
    slug: "settimeout-vs-setinterval",
    title: "Compare setTimeout and setInterval",
    description: "Run a callback once, then repeat a second callback until it is cleared.",
    seoTitle: "JavaScript setTimeout vs setInterval Example",
    seoDescription: "See the difference between setTimeout and setInterval. Run a one-time callback, count recurring ticks, and stop the interval with clearInterval.",
    language: "javascript",
    tags: ["Timers", "Async", "Callbacks"],
    goal: "explore",
    longDescription: "setTimeout schedules one callback after a delay. setInterval schedules recurring callbacks until you cancel the interval. The demo starts an interval from the one-shot callback and ends it after three ticks.",
    howItWorks: [
      { heading: "Schedule the one-time callback", body: "The outer setTimeout logs a message and starts the recurring work. The delay is a minimum, so a busy browser may run it later." },
      { heading: "Save the interval ID", body: "The interval callback increments a counter. On the third tick, clearInterval cancels the pending repetition." },
    ],
    commonMistakes: ["Passing the result of a function call instead of passing a callback.", "Leaving an interval running after the associated screen or task has ended."],
    whenToUse: "Use a timeout for a delayed reminder and an interval for short repeating work. Schedule the next timeout after an async operation completes if the runs must never overlap.",
    faq: [
      { question: "How do I cancel a scheduled timeout?", answer: "Save the ID returned by setTimeout and pass it to clearTimeout before the callback runs." },
      { question: "Can a timer guarantee an exact schedule?", answer: "No. The callback waits for the event loop, and browsers may throttle timers in background tabs." },
    ],
    tryThis: "Change the stop condition to five ticks and increase the interval delay so the updates are easier to follow.",
    expectedResult: "Timeout fired appears first. Interval tick 1, 2, and 3 follow, and then the interval stops.",
    code: `setTimeout(() => {
  console.log("Timeout fired");

  let count = 0;
  const interval = setInterval(() => {
    count++;
    console.log("Interval tick", count);
    if (count === 3) clearInterval(interval);
  }, 30);
}, 30);`,
  },
  {
    slug: "promise-any",
    title: "Get the first successful Promise result",
    description: "Use Promise.any to wait for a success across multiple attempts.",
    seoTitle: "JavaScript Promise.any() First Success Example",
    seoDescription: "Find the first fulfilled promise with Promise.any(). Run successful and all-failed attempts and inspect the AggregateError when none succeed.",
    language: "javascript",
    tags: ["Promises", "Async", "Errors"],
    goal: "explore",
    longDescription: "Use Promise.any() when several independent sources can produce an acceptable result. The first fulfillment resolves the combined promise. Rejections matter only if every input rejects.",
    howItWorks: [
      { heading: "Start several attempts", body: "The primary source is already rejected. A backup source fulfills and the combined promise returns its value." },
      { heading: "Handle complete failure", body: "The second batch rejects twice. Promise.any() reports an AggregateError whose errors array contains the rejection reasons in input order." },
    ],
    commonMistakes: ["Using Promise.race() when an early rejection should be ignored.", "Assuming other operations stop when the first one succeeds."],
    whenToUse: "Use it when the first usable result from independent sources is enough, such as reading from redundant caches. Cancel unused requests separately when needed.",
    faq: [
      { question: "What happens if Promise.any gets an empty array?", answer: "It rejects with an AggregateError that has an empty errors array." },
      { question: "Does Promise.any return results in input order?", answer: "It returns the single first fulfilled value. For an all-rejected batch, the error list follows input order." },
    ],
    tryThis: "Make the backup reject in the first batch and compare the logged number of failed attempts.",
    expectedResult: "The console prints Result: Backup, followed by Failed attempts: 2 for the separate batch in which every input rejects.",
    code: `async function showFirstSuccess(attempts) {
  try {
    console.log("Result:", await Promise.any(attempts));
  } catch (error) {
    console.log("Failed attempts:", error.errors.length);
  }
}

async function run() {
  await showFirstSuccess([
    Promise.reject(new Error("Primary unavailable")),
    Promise.resolve("Backup"),
  ]);

  await showFirstSuccess([
    Promise.reject(new Error("Primary unavailable")),
    Promise.reject(new Error("Backup unavailable")),
  ]);
}

void run();`,
  },
  {
    slug: "structuredclone-transfer",
    title: "Transfer an ArrayBuffer with structuredClone",
    description: "Move binary data to a new owner and see the source buffer detach.",
    seoTitle: "Transfer an ArrayBuffer with JavaScript structuredClone",
    seoDescription: "Use the structuredClone transfer option with an ArrayBuffer. Inspect the moved bytes and see why the original buffer can no longer be used.",
    language: "javascript",
    tags: ["ArrayBuffer", "Structured clone", "Binary data"],
    goal: "explore",
    longDescription: "structuredClone() normally copies an ArrayBuffer. Its transfer option moves the buffer to the result instead. The source buffer is detached, so the source owner can no longer read or write those bytes.",
    howItWorks: [
      { heading: "Keep the buffer in the data being cloned", body: "The cloned object contains the buffer, and the transfer list points to that same buffer. The result now owns the bytes." },
      { heading: "Read from a new view", body: "The original buffer has a byteLength of zero after transfer. A Uint8Array view over the result still exposes all three values." },
    ],
    commonMistakes: ["Using the original buffer after the transfer.", "Adding a typed array view to the transfer list. List its underlying buffer."],
    whenToUse: "Use transfer when only the receiver needs to keep binary data, for example when handing media data to a worker through a transferable messaging API.",
    faq: [
      { question: "What if I want both sides to read the data?", answer: "Leave the ArrayBuffer out of the transfer list to make a copy. Each side then keeps its own buffer." },
      { question: "Can I transfer any type of JavaScript object?", answer: "Transfer is limited to transferable values. ArrayBuffer is one example, and plain objects cannot be transferred directly as owners of resources." },
    ],
    tryThis: "Remove the transfer option and rerun. The original buffer should retain its byte length while the new view has the same values.",
    expectedResult: "The console prints Original bytes: 0 and Moved values: 3, 6, 9.",
    code: `const bytes = new Uint8Array([3, 6, 9]);
const original = bytes.buffer;
const moved = structuredClone({ buffer: original }, { transfer: [original] });

console.log("Original bytes:", original.byteLength);
console.log("Moved values:", new Uint8Array(moved.buffer).join(", "));`,
  },
  {
    slug: "intl-numberformat-currency",
    title: "Format currency with Intl.NumberFormat",
    description: "Format the same amount as USD and JPY with their usual decimal places.",
    seoTitle: "Format Currency with JavaScript Intl.NumberFormat",
    seoDescription: "Format prices with Intl.NumberFormat in JavaScript. Choose a locale and a currency code, then compare symbol placement and decimal digits.",
    language: "javascript",
    tags: ["Numbers", "Intl", "Currency"],
    goal: "solve",
    longDescription: "Intl.NumberFormat can render a monetary amount using a locale's display conventions and the currency's usual fraction digits. A US dollar amount commonly shows cents, while Japanese yen normally has no decimal places.",
    howItWorks: [
      { heading: "Set the currency style", body: "Pass style: currency and an ISO currency code like USD or JPY. The locale controls the displayed separators and symbol placement." },
      { heading: "Format the amount for display", body: "The formatter rounds the displayed string to the chosen number of digits. The input number remains unchanged." },
    ],
    commonMistakes: ["Adding a dollar sign by hand and assuming separators and digits work the same everywhere.", "Using formatted strings as numeric values for later calculations."],
    whenToUse: "Format already-calculated amounts for prices, totals, and receipts. Keep currency conversion and monetary arithmetic in the data layer.",
    faq: [
      { question: "Does Intl.NumberFormat convert between currencies?", answer: "No. The same input amount is displayed for each currency. Exchange rates and conversions are a separate operation." },
      { question: "How do I show the currency code instead of the symbol?", answer: "Set currencyDisplay to code. This is useful when a symbol such as $ could represent several currencies." },
    ],
    tryThis: "Use fr-FR with EUR and compare the separators and symbol placement. Then try currencyDisplay: 'code'.",
    expectedResult: "US English formats 1234.5 as $1,234.50 for US dollars and ¥1,235 for Japanese yen.",
    code: `const amount = 1234.5;

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const yen = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "JPY",
});

console.log(dollars.format(amount));
console.log(yen.format(amount));`,
  },
  {
    slug: "urlsearchparams",
    title: "Read and update URL query parameters",
    description: "Parse a search query, read repeated filters, and change the page value.",
    seoTitle: "Read and Update Query Strings with URLSearchParams",
    seoDescription: "Parse a URL query string with URLSearchParams in JavaScript. Read one or many values, update a parameter, and see the encoded result.",
    language: "javascript",
    tags: ["URLs", "Search", "Query strings"],
    goal: "solve",
    longDescription: "Search URLs often include one search term and several values for the same filter. URLSearchParams handles decoding and lets you work on those values without manually splitting the query string.",
    howItWorks: [
      { heading: "Read single and repeated values", body: "get() returns the first value and getAll() returns every value for a key. Query syntax decodes plus signs as spaces." },
      { heading: "Replace the page parameter", body: "set() replaces the value for a key and removes other entries for that key. toString() serializes the full query with the values encoded again." },
    ],
    commonMistakes: ["Passing a full URL string to URLSearchParams. Use new URL(address).searchParams for complete URLs.", "Using get() when the application needs every repeated filter."],
    whenToUse: "Use URLSearchParams to read a page number, search term, or repeated filters from location.search before deciding what results to display.",
    faq: [
      { question: "What does get return for an absent parameter?", answer: "It returns null. An explicit but empty parameter returns an empty string." },
      { question: "Do edits automatically change the browser address?", answer: "A standalone URLSearchParams instance only changes its own data. Navigate or use the History API to update the address." },
    ],
    tryThis: "Add another tag with append, then replace all tag values with set. Compare the query strings.",
    expectedResult: "The first lines show winter coats and blue, green. The last line retains both tags and ends in page=2.",
    code: `const params = new URLSearchParams("?q=winter+coats&tag=blue&tag=green&page=1");

console.log(params.get("q"));
console.log(params.getAll("tag").join(", "));

params.set("page", "2");
console.log(params.toString());`,
  },
  {
    slug: "array-from",
    title: "Create arrays with Array.from",
    description: "Generate a number range and convert a Set to an array.",
    seoTitle: "JavaScript Array.from() Range and Iterable Examples",
    seoDescription: "Create an array from a Set or build a number range with Array.from(). See how its mapping callback receives a value and index.",
    language: "javascript",
    tags: ["Arrays", "Iterables", "Set"],
    goal: "solve",
    longDescription: "Array.from() creates an array from an iterable or an array-like object. With a length and a mapping callback, it can also generate values directly, which is handy for small ranges.",
    howItWorks: [
      { heading: "Generate values from indexes", body: "The object supplies a length of five. The callback sees each index and adds one to make a range starting at 1." },
      { heading: "Convert an iterable", body: "The Set yields values in insertion order. Array.from() places those values in an array you can index, slice, or map." },
    ],
    commonMistakes: ["Assuming the mapping callback's first argument is the index. The index is the second argument.", "Using Array.from to copy nested objects when you need independent copies."],
    whenToUse: "Use it to build small ranges, create arrays from Sets, or apply array methods to DOM collections such as the result of querySelectorAll.",
    faq: [
      { question: "Can I map values during conversion?", answer: "Yes. Pass a mapping function as the second argument to transform each value as it is inserted." },
      { question: "What is an array-like object?", answer: "It has a length and may have integer-indexed properties, even when it does not provide its own iterator." },
    ],
    tryThis: "Change the requested length to six and the callback to index * 2. Then add a third character to the Set.",
    expectedResult: "The generated range is 1, 2, 3, 4, 5. The converted Set prints J, S in insertion order.",
    code: `const range = Array.from({ length: 5 }, (_, index) => index + 1);
const initials = Array.from(new Set(["J", "S"]));

console.log(range.join(", "));
console.log(initials.join(", "));`,
  },
  {
    slug: "object-to-query-string",
    title: "Convert an object to a URL query string",
    description: "Serialize optional filters and arrays as URL-safe key-value pairs.",
    seoTitle: "Convert an Object to a Query String in JavaScript",
    seoDescription: "Turn an object of filters into a URL query string in JavaScript. Keep repeated array values, skip null fields, and let URLSearchParams encode the result.",
    language: "javascript",
    tags: ["URLs", "Objects", "Serialization"],
    goal: "solve",
    longDescription: "A filter object can contain a single search term, repeated labels, and optional values. This example turns each entry into one or more URL parameters. Arrays become repeated keys so the receiver can retrieve all of them.",
    howItWorks: [
      { heading: "Define what missing values mean", body: "The loop skips null and undefined. Other scalar values, including 0 and false, are converted to strings and kept." },
      { heading: "Append values and let the browser encode them", body: "For each item in an array, append one parameter using its original key. URLSearchParams escapes characters like the ampersand inside a search term." },
    ],
    commonMistakes: ["Joining key-value pairs yourself without escaping their data.", "Passing an object containing arrays directly to URLSearchParams and expecting repeated keys."],
    whenToUse: "Use this to build links or GET requests from an object of scalar and array filters. Agree on the array convention with the service that reads the URL.",
    faq: [
      { question: "Does the resulting string include a leading question mark?", answer: "No. Assign it to a URL's search property or prefix it with a question mark when assembling a relative URL." },
      { question: "How do I serialize nested objects?", answer: "Choose a format agreed on by the receiver, such as named nested parameters or a JSON string inside a single parameter." },
    ],
    tryThis: "Add inStock: false, add more tags, and remove the search term. Check which values remain in the output.",
    expectedResult: "The console prints q=tea+%26+cake&tag=iced&tag=hot&page=2. The null sort value is omitted.",
    code: `function toQueryString(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== null && item !== undefined) params.append(key, String(item));
    }
  }
  return params.toString();
}

console.log(toQueryString({
  q: "tea & cake",
  tag: ["iced", "hot"],
  page: 2,
  sort: null,
}));`,
  },
  {
    slug: "class-vs-prototype",
    title: "Compare JavaScript classes and prototypes",
    description: "Build two constructors and see where their methods live.",
    seoTitle: "JavaScript Class vs Prototype with Runnable Examples",
    seoDescription: "Compare a JavaScript class with a constructor function and a prototype method. Inspect both instances and see how they share their methods.",
    language: "javascript",
    tags: ["Classes", "Prototypes", "Objects"],
    goal: "explore",
    longDescription: "JavaScript classes use prototype chains. Instance data such as name belongs on each object, while instance methods defined in a class body usually live on its prototype. A constructor function can set up a similar arrangement explicitly.",
    howItWorks: [
      { heading: "Define a shared method in a class", body: "The class constructor assigns the name to the new instance. The greet method lives on ClassGreeter.prototype, where all instances can find it." },
      { heading: "Assign a method to a constructor prototype", body: "The function assigns the same kind of own property. Assigning greet to its prototype lets the new instances find the method through the same lookup mechanism." },
    ],
    commonMistakes: ["Putting shared mutable data on a prototype when each instance needs its own copy.", "Assuming that a class constructor can be invoked like an ordinary function without new."],
    whenToUse: "Use class syntax for many kinds of reusable object with shared behavior. Read the prototype chain when you need to understand a lookup or maintain older constructor code.",
    faq: [
      { question: "Does each instance get its own copy of a class method?", answer: "Ordinary instance methods declared in the class body are shared through the prototype. Fields initialized to arrow functions create own properties." },
      { question: "How do I read an object's prototype?", answer: "Call Object.getPrototypeOf(instance). The example compares that object with each constructor's prototype." },
    ],
    tryThis: "Create a second ClassGreeter and compare its greet function to ada.greet with strict equality.",
    expectedResult: "The console prints Hello, Ada and Hello, Lin, then true twice for the checks against each constructor's prototype.",
    code: `class ClassGreeter {
  constructor(name) {
    this.name = name;
  }

  greet() {
    return "Hello, " + this.name;
  }
}

function PrototypeGreeter(name) {
  this.name = name;
}

PrototypeGreeter.prototype.greet = function () {
  return "Hello, " + this.name;
};

const ada = new ClassGreeter("Ada");
const lin = new PrototypeGreeter("Lin");
console.log(ada.greet());
console.log(lin.greet());
console.log(Object.getPrototypeOf(ada) === ClassGreeter.prototype);
console.log(Object.getPrototypeOf(lin) === PrototypeGreeter.prototype);`,
  },
  {
    slug: "javascript-getters-setters",
    title: "Use JavaScript getters and setters",
    description: "Validate a temperature on assignment and format it on access.",
    seoTitle: "JavaScript Getters and Setters with a Class Example",
    seoDescription: "Learn how getters and setters work in a JavaScript class. Try a temperature property that validates assignments and formats its stored value.",
    language: "javascript",
    tags: ["Classes", "Objects", "Validation"],
    goal: "explore",
    longDescription: "Getters and setters let an object run code when a property is read or assigned. Here, a setter checks a new temperature before storing it and a separate getter generates a display label.",
    howItWorks: [
      { heading: "Validate assignments", body: "Assigning to celsius calls the setter. It checks for a finite number at or above absolute zero before updating the private field." },
      { heading: "Read the current value or its label", body: "The celsius getter returns the number. Accessing label formats it with a unit. Read both through normal property syntax." },
    ],
    commonMistakes: ["Assigning to this.celsius from inside the celsius setter, which invokes it recursively.", "Calling a getter with parentheses as if it were a method."],
    whenToUse: "Use accessors when property-style reads and writes fit the interface, and keep their work short enough to match that expectation.",
    faq: [
      { question: "Can a JavaScript property have only a getter?", answer: "Yes. Reading the property calls the getter, and assigning to it fails in strict mode if there is no setter." },
      { question: "When should I use a method instead of a getter?", answer: "Use a method when the operation takes arguments, performs significant work, or triggers side effects callers should see explicitly." },
    ],
    tryThis: "Set celsius to 0 and read the label. Then try assigning a string and read the label again after the error.",
    expectedResult: "The console prints 20 °C and 25 °C, then Temperature must be at or above absolute zero.",
    code: `class Thermometer {
  #celsius = 20;

  get celsius() {
    return this.#celsius;
  }

  set celsius(value) {
    if (!Number.isFinite(value) || value < -273.15) {
      throw new RangeError("Temperature must be at or above absolute zero.");
    }
    this.#celsius = value;
  }

  get label() {
    return this.celsius + " °C";
  }
}

const room = new Thermometer();
console.log(room.label);
room.celsius = 25;
console.log(room.label);

try {
  room.celsius = -300;
} catch (error) {
  console.log(error.message);
}`,
  },
  {
    slug: "javascript-symbol",
    title: "Use a Symbol as an object property key",
    description: "Attach metadata under a key that cannot collide with a string key.",
    seoTitle: "JavaScript Symbol as an Object Property Key",
    seoDescription: "Try a JavaScript Symbol key alongside a plain string key. See why equal descriptions still produce different symbols and how to read either property.",
    language: "javascript",
    tags: ["Symbols", "Objects", "Metadata"],
    goal: "explore",
    longDescription: "Each call to Symbol() creates a unique primitive. Symbols can serve as object keys when different parts of a program need to attach their own metadata without choosing the same string key.",
    howItWorks: [
      { heading: "Create a symbol and retain it", body: "The symbol's description helps identify it when debugging. Keep the symbol itself so you can use it again as a key." },
      { heading: "Store values using different key types", body: "The object has both a string property named status and a symbol property with the description status. Bracket access with the symbol reads only the latter." },
    ],
    commonMistakes: ["Creating a fresh Symbol with the same description and using it to look up an existing property.", "Treating a symbol key as a security boundary. Callers can discover symbol keys by reflection."],
    whenToUse: "Use a symbol key for library metadata that should not collide with the host object's own string keys.",
    faq: [
      { question: "How do I list an object's symbol keys?", answer: "Object.getOwnPropertySymbols returns the object's own symbol keys. Reflect.ownKeys includes both string and symbol keys." },
      { question: "Does JSON.stringify include symbol-keyed properties?", answer: "No. Use a string key for data that must survive a JSON round trip." },
    ],
    tryThis: "Log Reflect.ownKeys(task). Then look up the internal value with a fresh Symbol('status').",
    expectedResult: "The console prints Public status: queued and Internal status: 204. The comparison of separately created symbols prints false.",
    code: `const statusKey = Symbol("status");
const task = { status: "queued", [statusKey]: 204 };

console.log("Public status:", task.status);
console.log("Internal status:", task[statusKey]);
console.log(statusKey === Symbol("status"));`,
  },
  {
    slug: "javascript-weakmap",
    title: "Attach per-object metadata with WeakMap",
    description: "Track visits by object identity without adding fields to the objects.",
    seoTitle: "JavaScript WeakMap Example for Object Metadata",
    seoDescription: "Store metadata for individual JavaScript objects with WeakMap. Run a visit counter and see why a copied object has a different entry.",
    language: "javascript",
    tags: ["WeakMap", "Objects", "Metadata"],
    goal: "explore",
    longDescription: "A WeakMap can associate a value with an object without keeping that key alive by itself. This example records visit counts beside two profile objects and checks whether a separate copy has a count.",
    howItWorks: [
      { heading: "Use the object as the key", body: "get(profile) reads the count for that exact object. Missing entries start at zero, and set() records the next count." },
      { heading: "Compare identities", body: "The copied profile has the same name but a distinct identity, so the WeakMap has no visit record for it." },
    ],
    commonMistakes: ["Using strings or numeric IDs as WeakMap keys.", "Trying to list all keys or read a size. WeakMap does not expose those operations."],
    whenToUse: "Use a WeakMap to associate metadata with DOM elements, immutable records, or other objects whose lifetime your code does not control.",
    faq: [
      { question: "When should I use Map instead of WeakMap?", answer: "Use Map when keys are primitive IDs, when you need to list entries, or when you want the map itself to keep the keys reachable." },
      { question: "Can I test when a WeakMap entry is collected?", answer: "The timing of garbage collection is up to the runtime. Code should only rely on lookup behavior for keys it still holds." },
    ],
    tryThis: "Call visit for Lin twice more. Then use const sameAda = ada and check whether that alias has a record.",
    expectedResult: "The console records two visits for Ada and one for Lin. The copied object has no entry, so the final value is false.",
    code: `const counts = new WeakMap();
const ada = { name: "Ada" };
const lin = { name: "Lin" };

function visit(profile) {
  counts.set(profile, (counts.get(profile) ?? 0) + 1);
}

visit(ada);
visit(lin);
visit(ada);

for (const profile of [ada, lin]) {
  const count = counts.get(profile);
  console.log(profile.name + " visited " + count + (count === 1 ? " time" : " times"));
}
console.log("Copied object has data:", counts.has({ ...ada }));`,
  },
  {
    slug: "javascript-generators",
    title: "Generate values lazily with function*",
    description: "Yield a range, then inspect how next moves the generator forward.",
    seoTitle: "JavaScript Generator Functions and yield Example",
    seoDescription: "Create a JavaScript generator with function* and yield. Iterate over a range and call next() to retrieve individual values as needed.",
    language: "javascript",
    tags: ["Functions", "Iterables", "Generators"],
    goal: "explore",
    longDescription: "A generator pauses at each yield and resumes on demand. That lets a consumer read individual values without making the entire result array in advance. This example uses a small range so you can inspect both ways of consuming it.",
    howItWorks: [
      { heading: "Pause execution at yield", body: "Call range(3) to create a generator. Each call to next() resumes the loop until it yields the next number or reaches the end." },
      { heading: "Choose how much to consume", body: "Spread reads the first generator to completion. The second generator is independent and only advances as far as the two calls to next()." },
    ],
    commonMistakes: ["Reusing an exhausted generator instead of calling the generator function again.", "Spreading an infinite generator into an array."],
    whenToUse: "Use a generator when values can be produced incrementally, such as walking a tree, reading a sequence of chunks, or making a traversal composable.",
    faq: [
      { question: "What does generator.next() return?", answer: "It returns an object containing value and done. When done is true, the generator has completed." },
      { question: "Can a for...of loop read a generator?", answer: "Yes. It pulls yielded values in order and stops when the generator reports that it is done." },
    ],
    tryThis: "Call next() two more times and log the whole return object. Look at done once all three values are read.",
    expectedResult: "The console prints the full range 0, 1, 2. The second generator then yields 0 and 1 in two individual steps.",
    code: `function* range(length) {
  for (let index = 0; index < length; index++) {
    yield index;
  }
}

console.log([...range(3)].join(", "));

const steps = range(3);
console.log("First:", steps.next().value);
console.log("Next:", steps.next().value);`,
  },
];

const typescriptExamples: Guide[] = [
  {
    slug: "typescript-enums-vs-unions",
    title: "Compare TypeScript enums and literal unions",
    description: "Represent the same order statuses with and without a runtime object.",
    seoTitle: "TypeScript Enums vs String Literal Unions",
    seoDescription: "Compare a TypeScript string enum and a string literal union. Try the same allowed statuses and inspect which declaration gives you a runtime object.",
    language: "typescript",
    tags: ["Types", "Enums", "Literal types"],
    goal: "explore",
    longDescription: "A string literal union describes which strings TypeScript should accept. A normal string enum also gives you named values to use in JavaScript at runtime. This example models the same two statuses both ways.",
    howItWorks: [
      { heading: "Read named members from an enum", body: "Use OrderStatus.Shipped to select the string value shipped. Object.values() can read the runtime enum object's values." },
      { heading: "Pass a checked string literal", body: "The Status alias accepts pending or shipped. TypeScript checks the call, and the alias is erased when the code runs." },
    ],
    commonMistakes: ["Treating a literal union as an object you can enumerate at runtime.", "Expecting TypeScript annotations to validate unchecked data from a server."],
    whenToUse: "Choose a union for a type that mirrors existing string data. Choose a regular enum when named runtime members belong in your public interface.",
    faq: [
      { question: "Can a union come from a runtime array?", answer: "Yes. Declare an array with as const and use typeof values[number] to derive the union of its element types." },
      { question: "Does every enum compile to a runtime object?", answer: "A regular enum does. A const enum can be inlined depending on the compiler and its settings." },
    ],
    tryThis: "Pass delivered to showUnion and inspect the type diagnostic. Then add delivered to the union and the enum.",
    expectedResult: "Both status representations print shipped. The enum also prints pending, shipped from its runtime object.",
    code: `enum OrderStatus {
  Pending = "pending",
  Shipped = "shipped",
}

type Status = "pending" | "shipped";

function showEnum(status: OrderStatus) {
  console.log("Enum:", status);
}

function showUnion(status: Status) {
  console.log("Union:", status);
}

showEnum(OrderStatus.Shipped);
showUnion("shipped");
console.log("Enum values:", Object.values(OrderStatus).join(", "));`,
  },
  {
    slug: "typescript-satisfies",
    title: "Check a configuration with TypeScript satisfies",
    description: "Validate a route table while keeping its specific keys and values.",
    seoTitle: "TypeScript satisfies Operator with a Config Example",
    seoDescription: "Check a route configuration with TypeScript satisfies without widening it to a generic record. Try a typo and inspect the type feedback.",
    language: "typescript",
    tags: ["Types", "Configuration", "Objects"],
    goal: "solve",
    longDescription: "The satisfies operator checks that an expression matches a type while retaining the expression's resulting type. The route table in this example keeps its named home and settings keys while checking that every entry has the required shape.",
    howItWorks: [
      { heading: "Describe an entry", body: "Each Route has a path string and a requiresLogin boolean. Record<string, Route> applies that requirement to every named entry." },
      { heading: "Keep the named keys", body: "satisfies checks the object against the record, while keyof typeof routes still produces home and settings. The reader can use those keys to access known entries." },
    ],
    commonMistakes: ["Using as to silence a mismatch that you actually want TypeScript to catch.", "Assuming satisfies validates values at runtime. It is removed by the transpiler."],
    whenToUse: "Use satisfies for configuration objects, lookup tables, and presets when you want both shape checks and editor suggestions for the actual keys.",
    faq: [
      { question: "How is satisfies different from a type annotation?", answer: "A variable annotation gives the variable the declared type. satisfies checks compatibility while keeping the expression's resulting type, which can expose more precise keys." },
      { question: "Does satisfies make every string a literal type?", answer: "No. Inference depends on the expression and the target type. Use as const when you explicitly want literal values and readonly properties." },
    ],
    tryThis: "Change requiresLogin on settings to the string yes and inspect the type warning. Then try passing unknown to getRoute.",
    expectedResult: "The console prints Home: / and Settings require a sign-in: true for the two known route entries.",
    code: `type Route = { path: string; requiresLogin: boolean };

const routes = {
  home: { path: "/", requiresLogin: false },
  settings: { path: "/settings", requiresLogin: true },
} satisfies Record<string, Route>;

function getRoute(name: keyof typeof routes) {
  return routes[name];
}

console.log("Home:", getRoute("home").path);
console.log("Settings require a sign-in:", getRoute("settings").requiresLogin);`,
  },
  {
    slug: "typescript-mapped-types",
    title: "Build a mapped type in TypeScript",
    description: "Reuse a set of option keys to create a matching table of display labels.",
    seoTitle: "TypeScript Mapped Types with keyof Example",
    seoDescription: "Use a TypeScript mapped type to create a label for every option key. Add a preference and see which labels the type checker requires.",
    language: "typescript",
    tags: ["Types", "Objects", "Mapped types"],
    goal: "solve",
    longDescription: "A mapped type creates properties by iterating over a set of keys at compile time. The feature preference keys in this example are reused to define the expected display labels, so both tables stay in sync as features are added.",
    howItWorks: [
      { heading: "Iterate over the input keys", body: "keyof T is the union of the keys of T. The mapped type uses [Key in keyof T] to create one property per key." },
      { heading: "Give each new property a label", body: "All mapped properties are strings. The labels object provides them, and the regular JavaScript code reads each label and its corresponding boolean preference." },
    ],
    commonMistakes: ["Expecting a mapped type to construct an object at runtime.", "Using a generic string index signature when you need a label for each specific key."],
    whenToUse: "Use mapped types for related object shapes such as labels, validation errors, transformed payloads, or feature flags.",
    faq: [
      { question: "Can a mapped type use the original property's type?", answer: "Yes. Use T[Key] as the property type or as the input to a further type transformation." },
      { question: "Can mapped types change property names?", answer: "Yes. An as clause inside the key mapping can rename keys, including through template literal types." },
    ],
    tryThis: "Add largerText to Preferences and preferences. Add its label when TypeScript points out the missing entry.",
    expectedResult: "The console prints Dark mode: ON and Compact view: OFF, with both labels drawn from the matching key table.",
    code: `type Preferences = {
  darkMode: boolean;
  compact: boolean;
};

type Labels<T> = {
  [Key in keyof T]: string;
};

const preferences: Preferences = { darkMode: true, compact: false };
const labels: Labels<Preferences> = {
  darkMode: "Dark mode",
  compact: "Compact view",
};

for (const key of Object.keys(preferences) as (keyof Preferences)[]) {
  console.log(labels[key] + ":", preferences[key] ? "ON" : "OFF");
}`,
  },
];

export const SEARCH_EXAMPLE_CATEGORIES: SnippetCategory[] = [
  { name: "JavaScript recipes", snippets: javascriptExamples },
  { name: "TypeScript recipes", snippets: typescriptExamples },
];
