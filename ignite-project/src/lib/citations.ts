import type { Paper } from "@/types/project";

function splitAuthorName(fullName: string): { last: string; initials: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { last: "", initials: "" };
  }
  if (parts.length === 1) {
    return { last: parts[0], initials: "" };
  }
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((part) => `${part.charAt(0).toUpperCase()}.`)
    .join(" ");
  return { last, initials };
}

function getLastName(fullName: string): string {
  return splitAuthorName(fullName).last;
}

function formatYear(year: number): string {
  return Number.isFinite(year) && year > 0 ? String(year) : "n.d.";
}

function ensureTerminalPeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function formatAPA(paper: Paper): string {
  const authors = paper.authors.map((a) => a.trim()).filter(Boolean);
  let authorPart = "";

  if (authors.length > 0) {
    const formattedAuthors = authors.map((author) => {
      const { last, initials } = splitAuthorName(author);
      return initials ? `${last}, ${initials}` : last;
    });

    if (formattedAuthors.length === 1) {
      authorPart = formattedAuthors[0];
    } else if (formattedAuthors.length === 2) {
      authorPart = `${formattedAuthors[0]}, & ${formattedAuthors[1]}`;
    } else if (formattedAuthors.length <= 20) {
      authorPart = `${formattedAuthors.slice(0, -1).join(", ")}, & ${formattedAuthors[formattedAuthors.length - 1]}`;
    } else {
      authorPart = `${formattedAuthors.slice(0, 19).join(", ")}, ... ${formattedAuthors[formattedAuthors.length - 1]}`;
    }
  }

  const yearPart = `(${formatYear(paper.year)}).`;
  const titlePart = ensureTerminalPeriod(paper.title);
  const doiPart = paper.doi?.trim()
    ? `https://doi.org/${paper.doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}`
    : "";

  const segments = [authorPart, yearPart, titlePart, doiPart].filter(Boolean);
  return segments.join(" ");
}

export function formatIEEE(paper: Paper, index = 1): string {
  const authors = paper.authors.map((a) => a.trim()).filter(Boolean);
  let authorPart = "";

  if (authors.length > 0) {
    const formattedAuthors = authors.map((author) => {
      const { last, initials } = splitAuthorName(author);
      return initials ? `${initials} ${last}` : last;
    });

    if (formattedAuthors.length === 1) {
      authorPart = formattedAuthors[0];
    } else if (formattedAuthors.length === 2) {
      authorPart = `${formattedAuthors[0]} and ${formattedAuthors[1]}`;
    } else if (formattedAuthors.length <= 6) {
      authorPart = `${formattedAuthors.slice(0, -1).join(", ")}, and ${formattedAuthors[formattedAuthors.length - 1]}`;
    } else {
      authorPart = `${formattedAuthors[0]} et al.`;
    }
  }

  const titleTrimmed = paper.title.trim();
  const titlePart = titleTrimmed ? `"${titleTrimmed},"` : "";
  const yearPart = Number.isFinite(paper.year) && paper.year > 0 ? `${paper.year}` : "";
  const doiClean = paper.doi?.trim()
    ? `doi: ${paper.doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}.`
    : "";

  const parts: string[] = [`[${index}]`];
  if (authorPart) parts.push(`${authorPart},`);
  if (titlePart) parts.push(titlePart);
  if (yearPart) parts.push(doiClean ? `${yearPart},` : `${yearPart}.`);
  if (doiClean) parts.push(doiClean);

  return parts.join(" ");
}

export function formatInTextAPA(paper: Paper): string {
  const authors = paper.authors.map((a) => a.trim()).filter(Boolean);
  const year = formatYear(paper.year);

  if (authors.length === 0) {
    const shortTitle = paper.title.trim().split(/\s+/).slice(0, 3).join(" ");
    return shortTitle ? `("${shortTitle}," ${year})` : `(${year})`;
  }

  const firstLast = getLastName(authors[0]);

  if (authors.length === 1) {
    return `(${firstLast}, ${year})`;
  }

  if (authors.length === 2) {
    const secondLast = getLastName(authors[1]);
    return `(${firstLast} & ${secondLast}, ${year})`;
  }

  return `(${firstLast} et al., ${year})`;
}
