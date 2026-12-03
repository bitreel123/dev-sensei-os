import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text, Heading, Link, Stack, Box, Spinner, SectionMessage, Lozenge } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  useEffect(() => { invoke('getEvidence').then(setData).catch((e) => setData({ error: String(e) })); }, []);
  if (!data) return <Spinner label="Searching open-access research" />;
  if (data.error) return <SectionMessage appearance="warning"><Text>{data.error}</Text></SectionMessage>;
  return (
    <Stack space="space.200">
      <Text>Open-access evidence for: <Lozenge>{data.summary}</Lozenge></Text>
      {data.papers.length === 0 && <Text>No open-access papers matched this task title yet. Try a disease, gene or drug name.</Text>}
      {data.papers.map((p) => (
        <Box key={p.link} padding="space.100">
          <Heading size="small">{p.title}</Heading>
          <Text>{p.journal} · {p.year}</Text>
          {p.quote ? <Text>“{p.quote}”</Text> : null}
          <Link href={p.link} openNewTab>Read source</Link>
        </Box>
      ))}
      <Text>Educational research evidence, not medical advice. Source: Europe PMC.</Text>
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
