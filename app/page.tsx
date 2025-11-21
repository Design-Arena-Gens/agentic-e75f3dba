'use client';

import { useState, useEffect } from 'react';

export default function Home() {
  const [status, setStatus] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isMonitoring) {
      interval = setInterval(async () => {
        try {
          const response = await fetch('/api/poll');
          const data = await response.json();

          if (data.processed > 0) {
            const timestamp = new Date().toLocaleTimeString();
            setLogs((prev) => [
              `[${timestamp}] Processed ${data.processed} order(s)`,
              ...prev.slice(0, 19),
            ]);
          }

          setStatus(`Monitoring... Last check: ${new Date().toLocaleTimeString()}`);
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 30000); // Poll every 30 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMonitoring]);

  const toggleMonitoring = () => {
    setIsMonitoring(!isMonitoring);
    if (!isMonitoring) {
      setStatus('Starting monitoring...');
    } else {
      setStatus('Monitoring stopped');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '40px 20px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
        background: 'white',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{
            fontSize: '36px',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '10px',
          }}>
            🤖 Delivery Automation Agent
          </h1>
          <p style={{ color: '#666', fontSize: '16px' }}>
            Automatically sends orders to delivery companies when you check the yellow box
          </p>
        </div>

        <div style={{
          background: '#f7f9fc',
          borderRadius: '12px',
          padding: '30px',
          marginBottom: '30px',
        }}>
          <h2 style={{ fontSize: '20px', marginBottom: '20px', color: '#333' }}>
            How it works:
          </h2>
          <ol style={{ color: '#555', lineHeight: '1.8', paddingLeft: '20px' }}>
            <li>Connect your Google Sheet with order information</li>
            <li>Check the yellow checkbox when ready to send</li>
            <li>The AI agent automatically sends the order to the delivery company</li>
            <li>Status updates in your sheet automatically</li>
          </ol>
        </div>

        <div style={{
          background: '#fff3cd',
          border: '2px solid #ffc107',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '30px',
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '15px', color: '#856404' }}>
            📋 Setup Required:
          </h3>
          <div style={{ color: '#856404', fontSize: '14px', lineHeight: '1.6' }}>
            <p style={{ marginBottom: '10px' }}>
              Add these environment variables to your Vercel project:
            </p>
            <ul style={{ paddingLeft: '20px', marginBottom: '10px' }}>
              <li><strong>SPREADSHEET_ID</strong>: Your Google Sheet ID</li>
              <li><strong>GOOGLE_CREDENTIALS</strong>: Service account JSON</li>
              <li><strong>OPENAI_API_KEY</strong>: Your OpenAI API key</li>
            </ul>
            <p style={{ fontSize: '12px', marginTop: '10px' }}>
              Sheet columns: Order#, Customer, Address, Phone, Items, Delivery Company, Send (checkbox), Status
            </p>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <button
            onClick={toggleMonitoring}
            style={{
              background: isMonitoring
                ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
                : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              color: 'white',
              border: 'none',
              padding: '16px 40px',
              fontSize: '18px',
              fontWeight: 'bold',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
              transition: 'transform 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {isMonitoring ? '⏸️ Stop Monitoring' : '▶️ Start Monitoring'}
          </button>
        </div>

        {status && (
          <div style={{
            background: '#e7f3ff',
            border: '1px solid #2196F3',
            borderRadius: '8px',
            padding: '15px',
            marginBottom: '20px',
            color: '#0d47a1',
            textAlign: 'center',
          }}>
            {status}
          </div>
        )}

        {logs.length > 0 && (
          <div style={{
            background: '#1e1e1e',
            borderRadius: '12px',
            padding: '20px',
            maxHeight: '300px',
            overflowY: 'auto',
          }}>
            <h3 style={{ color: '#4CAF50', fontSize: '16px', marginBottom: '15px' }}>
              📝 Activity Log:
            </h3>
            {logs.map((log, index) => (
              <div
                key={index}
                style={{
                  color: '#a9a9a9',
                  fontSize: '14px',
                  marginBottom: '8px',
                  fontFamily: 'monospace',
                }}
              >
                {log}
              </div>
            ))}
          </div>
        )}

        <div style={{
          marginTop: '40px',
          textAlign: 'center',
          color: '#999',
          fontSize: '14px',
        }}>
          <p>Powered by AI • Monitors your sheet every 30 seconds</p>
        </div>
      </div>
    </div>
  );
}
