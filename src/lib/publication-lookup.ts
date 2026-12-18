// Recognises a pasted PMID, PMCID, DOI or PubMed / PMC / Europe PMC / doi.org link in the search box.
export type PublicationRef = { kind: 'pmid' | 'pmcid' | 'doi'; value: string };
export function parsePublicationReference(input: string): PublicationRef | null {
  const text = input.trim();
  if (!text || text.length > 300) return null;
  const pubmed = /(?:pubmed(?:\.ncbi\.nlm\.nih\.gov)?|europepmc\.org\/(?:article|abstract)\/MED)\/(\d{1,9})(?:\D|$)/i.exec(text) ?? /^pmid[:\s]*(\d{1,9})$/i.exec(text) ?? /^(\d{5,9})$/.exec(text);
  if (pubmed?.[1]) return { kind: 'pmid', value: pubmed[1] };
  const pmc = /(?:^|[\/\s:])PMC(\d{1,12})(?:\D|$)/i.exec(text);
  if (pmc?.[1]) return { kind: 'pmcid', value: `PMC${pmc[1]}` };
  const doi = /(?:^|[\/\s:])(10\.\d{4,9}\/[^\s"<>]+)/.exec(text);
  if (doi?.[1]) return { kind: 'doi', value: doi[1].replace(/[.,;:)\]]+$/, '') };
  return null;
}
export function referenceQuery(ref: PublicationRef): string {
  if (ref.kind === 'pmid') return `EXT_ID:${ref.value} AND SRC:MED`;
  if (ref.kind === 'pmcid') return `PMCID:${ref.value}`;
  return `DOI:"${ref.value.replace(/["\\]/g, '')}"`;
}
