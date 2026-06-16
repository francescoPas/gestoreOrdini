import { useState, useEffect } from 'react';

function App() {
  const [status, setStatus] = useState('Loading...');

  useEffect(() => {
    console.log('App mounted');
    
    // Simulate a simple async operation
    const runTest = async () => {
      try {
        console.log('Testing basic async...');
        setStatus('✓ App loaded!');
      } catch (e) {
        console.error('Error:', e);
        setStatus('Error: ' + (e instanceof Error ? e.message : String(e)));
      }
    };
    
    runTest();
  }, []);

  return (
    <div style={{
      padding: '2rem',
      fontFamily: 'system-ui, sans-serif',
      textAlign: 'center'
    }}>
      <h1>Gestore Ordini - Test</h1>
      <p>{status}</p>
      <details style={{marginTop: '2rem', textAlign: 'left', maxWidth: '600px', margin: '2rem auto'}}>
        <summary>🔧 Diagnostica</summary>
        <pre style={{background: '#f5f5f5', padding: '1rem', overflow: 'auto', borderRadius: '4px'}}>
Apri la console del browser (F12)
per vedere i log dettagliati.

Passi completamento:
1. ✓ App renderizzato
2. ? Caricamento Supabase in corso...
        </pre>
      </details>
    </div>
  );
}

export default App;
