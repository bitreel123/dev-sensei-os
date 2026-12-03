import React, { useState } from 'react';
import ForgeReconciler, { Text, Heading, Link, Stack, Inline, Textfield, Button, DynamicTable, SectionMessage, Spinner } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const run = async () => {
    setLoading(true);
    try { setData(await invoke('searchTopic', { topic })); } catch (e) { setData({ error: String(e) }); }
    setLoading(false);
  };
  const rows = (data?.papers || []).map((p, i) => ({
    key: `r${i}`,
    cells: [
      { key: 'n', content: <Text>{i + 1}</Text> },
      { key: 't', content: <Link href={p.link} openNewTab>{p.title}</Link> },
      { key: 'j', content: <Text>{p.journal} · {p.year}</Text> },
      { key: 'q', content: <Text>“{p.quote}”</Text> },
    ],
  }));
  return (
    <Stack space="space.200">
      <Heading size="medium">Jeradin Research Dossier</Heading>
      <Inline space="space.100" alignBlock="end">
        <Textfield placeholder="e.g. tuberculosis drug resistance" value={topic} onChange={(e) => setTopic(e.target.value)} />
        <Button appearance="primary" onClick={run} isDisabled={loading}>Build dossier</Button>
      </Inline>
      {loading && <Spinner label="Searching open-access research" />}
      {data?.error && <SectionMessage appearance="warning"><Text>{data.error}</Text></SectionMessage>}
      {data?.papers && data.papers.length === 0 && <Text>No open-access papers matched. Try a disease, gene or drug name.</Text>}
      {rows.length > 0 && (
        <DynamicTable
          head={{ cells: [{ key: 'n', content: '#' }, { key: 't', content: 'Paper' }, { key: 'j', content: 'Journal · Year' }, { key: 'q', content: 'Key quote from abstract' }] }}
          rows={rows}
        />
      )}
      <Text>Educational research evidence, not medical advice. Source: Europe PMC open access.</Text>
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
