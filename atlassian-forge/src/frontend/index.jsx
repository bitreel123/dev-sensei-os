import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text, Heading, Link, Stack, Inline, Box, Spinner, SectionMessage, Lozenge, Textfield, Button, Strong } from '@forge/react';
import { invoke } from '@forge/bridge';

const Paper = ({ p }) => {
  const [open, setOpen] = useState(false);
  return (
    <Box padding="space.150" xcss={{ borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid', borderRadius: 'border.radius' }}>
      <Stack space="space.100">
        <Heading size="small">[{p.citation}] {p.title}</Heading>
        <Text>{[p.journal, p.year, p.citedBy ? `cited ${p.citedBy}×` : null].filter(Boolean).join(' · ')}</Text>
        <Text><Strong>Key finding:</Strong> “{p.quote}”</Text>
        {open ? <Text>{p.abstract}</Text> : null}
        <Inline space="space.150" alignBlock="center">
          <Button appearance="subtle" onClick={() => setOpen(!open)}>{open ? 'Hide full abstract' : 'Read full abstract'}</Button>
          {p.jeradinLink ? <Link href={p.jeradinLink} openNewTab>Analyze in Jeradin</Link> : null}
          <Link href={p.link} openNewTab>Original source</Link>
        </Inline>
      </Stack>
    </Box>
  );
};

const App = () => {
  const [data, setData] = useState(null);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(true);
  const run = (fn, payload) => { setLoading(true); invoke(fn, payload).then(setData).catch(() => setData({ status: 'unavailable', message: 'The search could not complete. Try again.', papers: [] })).finally(() => setLoading(false)); };
  useEffect(() => { run('getEvidence'); }, []);
  const search = () => { if (topic.trim()) run('searchTopic', { topic }); };
  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="end">
        <Box xcss={{ flexGrow: 1 }}><Textfield placeholder="Search another topic, e.g. glioblastoma immunotherapy" value={topic} onChange={(e) => setTopic(e.target.value)} /></Box>
        <Button appearance="primary" onClick={search} isDisabled={loading}>Search</Button>
      </Inline>
      {loading ? <Spinner label="Searching open-access research" /> : null}
      {!loading && data?.message ? <SectionMessage appearance="warning"><Text>{data.message}</Text><Button onClick={() => (topic.trim() ? search() : run('getEvidence'))}>Try again</Button></SectionMessage> : null}
      {!loading && data?.searched ? <Text>Evidence for: <Lozenge appearance="inprogress">{data.searched}</Lozenge></Text> : null}
      {!loading && data?.status === 'no_results' ? <Text>No open-access papers matched. Try a disease, gene or drug name.</Text> : null}
      {!loading && data?.brief ? (
        <SectionMessage appearance="information" title="Jeradin Evidence Brief">
          <Text>{data.brief.paperCount} open-access papers{data.brief.yearRange ? ` · ${data.brief.yearRange}` : ''} · {data.brief.totalCitations} total citations</Text>
          {data.brief.keyFindings.map((f) => <Text key={f.citation}>[{f.citation}] “{f.text}”</Text>)}
        </SectionMessage>
      ) : null}
      {!loading && data?.papers?.map((p) => <Paper key={p.link} p={p} />)}
      {!loading && data?.limitations ? <Text>{data.limitations}</Text> : null}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
