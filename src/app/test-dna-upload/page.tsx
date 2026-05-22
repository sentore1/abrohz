'use client';

import { useState } from 'react';

const TEST_DNA = `# rsid	chromosome	position	genotype
rs5186947	22	33736318	AA
rs6515354	16	6262630	AC
rs7031059	15	95279157	AA
rs1410071	14	4273060	AG
rs9592233	13	99504825	TT
rs3840626	22	47523902	GG
rs2710010	22	49633491	CT
rs5802938	20	93057004	TT
rs6164449	22	83207492	AA
rs7028426	13	74398605	GG`;

type LogEntry = {
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  timestamp: string;
};

export default function TestDNAUpload() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    batchCount: '-',
    successRate: '-',
    variantsAnalyzed: '-',
    processingTime: '-',
  });
  const [showMetrics, setShowMetrics] = useState(false);

  const log = (message: string, type: LogEntry['type'] = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, { message, type, timestamp }]);
  };

  const clearLog = () => {
    setLogs([]);
    setShowMetrics(false);
  };

  const testUpload = async () => {
    setIsLoading(true);
    clearLog();
    
    log('🧬 Starting DNA upload test with fixes applied...', 'info');
    log('📦 Test data: 10 variants', 'info');
    log('⚙️ Expected: 1 batch of 10 variants', 'info');
    log('⏱️ Expected delay: 0ms (only 1 batch)', 'info');

    const startTime = Date.now();

    try {
      log('📤 Sending DNA data to API...', 'info');

      const response = await fetch('/api/analyze-dna', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileContent: TEST_DNA,
        }),
      });

      const endTime = Date.now();
      const processingTime = ((endTime - startTime) / 1000).toFixed(1);

      if (response.ok) {
        const result = await response.json();
        log('✅ Upload successful!', 'success');
        log(`📊 Analysis ID: ${result.analysisId || 'N/A'}`, 'success');
        log(`⏱️ Total time: ${processingTime}s`, 'info');

        setShowMetrics(true);
        setMetrics((prev) => ({ ...prev, processingTime: `${processingTime}s` }));

        // Poll for results
        log('🔄 Polling for analysis results...', 'info');
        await pollResults(result.analysisId, processingTime);
      } else {
        const error = await response.json();
        log(`❌ Upload failed: ${response.status}`, 'error');
        log(`Error: ${JSON.stringify(error, null, 2)}`, 'error');

        if (response.status === 401) {
          log('⚠️ Authentication required. Please log in first.', 'warning');
        }
      }
    } catch (error: any) {
      log(`❌ Network error: ${error.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const pollResults = async (analysisId: string, uploadTime: string) => {
    let attempts = 0;
    const maxAttempts = 20;

    const poll = async () => {
      attempts++;

      try {
        const response = await fetch('/api/analyze-dna');
        const result = await response.json();

        if (result.status === 'completed') {
          log('✅ Analysis completed!', 'success');

          const batchInfo = result.results?.batch_info || {};
          setMetrics({
            batchCount: `${batchInfo.successful_batches || 0}/${batchInfo.total_batches || 0}`,
            successRate: `${batchInfo.success_rate || 0}%`,
            variantsAnalyzed: `${batchInfo.variants_with_insights || 0}`,
            processingTime: uploadTime,
          });

          log(`📊 Batches: ${batchInfo.successful_batches}/${batchInfo.total_batches}`, 'success');
          log(`📈 Success rate: ${batchInfo.success_rate}%`, 'success');
          log(`🧬 Variants analyzed: ${batchInfo.variants_with_insights}`, 'success');

          if (batchInfo.success_rate >= 80) {
            log('🎉 EXCELLENT! Fixes are working!', 'success');
          } else if (batchInfo.success_rate >= 50) {
            log('⚠️ PARTIAL SUCCESS. Some batches failed.', 'warning');
          } else {
            log('❌ LOW SUCCESS RATE. Check console logs.', 'error');
          }
        } else if (result.status === 'processing') {
          log(`⏳ Processing... (attempt ${attempts}/${maxAttempts})`, 'info');

          if (attempts < maxAttempts) {
            setTimeout(poll, 2000);
          } else {
            log('⏱️ Polling timeout. Check dashboard for results.', 'warning');
          }
        } else {
          log(`❌ Analysis failed: ${result.status}`, 'error');
        }
      } catch (error: any) {
        log(`❌ Polling error: ${error.message}`, 'error');
      }
    };

    poll();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 to-purple-900 p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-4xl font-bold text-purple-600 mb-2">
          🧬 DNA Upload Test (After Fixes)
        </h1>
        <p className="text-gray-600 mb-6">
          Test the DNA analysis with all fixes applied
        </p>

        <div className="bg-green-50 border-2 border-green-500 rounded-xl p-6 mb-6">
          <h3 className="text-xl font-bold text-green-800 mb-3">✅ Fixes Applied:</h3>
          <ul className="space-y-2 text-green-900">
            <li>
              <strong>jsonrepair</strong> installed - Handles malformed JSON
            </li>
            <li>
              <strong>Batch size reduced</strong> - 10 variants (was 50) for Groq
            </li>
            <li>
              <strong>Sequential processing</strong> - One batch at a time
            </li>
            <li>
              <strong>3-second delays</strong> - Between batches to avoid rate limits
            </li>
          </ul>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
          <strong className="text-blue-800">📋 Test DNA Data (10 variants):</strong>
        </div>

        <pre className="bg-gray-100 p-4 rounded-lg text-xs font-mono overflow-x-auto mb-6">
{TEST_DNA}
        </pre>

        <div className="flex gap-4 mb-6">
          <button
            onClick={testUpload}
            disabled={isLoading}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? '⏳ Testing...' : '🚀 Test Upload'}
          </button>
          <button
            onClick={clearLog}
            className="bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-700 transition-all"
          >
            🗑️ Clear Log
          </button>
        </div>

        {showMetrics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <div className="text-3xl font-bold text-purple-600">
                {metrics.batchCount}
              </div>
              <div className="text-sm text-gray-600 mt-1">Batches Processed</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <div className="text-3xl font-bold text-purple-600">
                {metrics.successRate}
              </div>
              <div className="text-sm text-gray-600 mt-1">Success Rate</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <div className="text-3xl font-bold text-purple-600">
                {metrics.variantsAnalyzed}
              </div>
              <div className="text-sm text-gray-600 mt-1">Variants Analyzed</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <div className="text-3xl font-bold text-purple-600">
                {metrics.processingTime}
              </div>
              <div className="text-sm text-gray-600 mt-1">Processing Time</div>
            </div>
          </div>
        )}

        <div className="bg-gray-900 text-gray-100 p-4 rounded-lg max-h-96 overflow-y-auto font-mono text-sm">
          {logs.length === 0 ? (
            <div className="text-gray-500">No logs yet. Click "Test Upload" to start.</div>
          ) : (
            logs.map((entry, index) => (
              <div
                key={index}
                className={`py-1 px-2 mb-1 border-l-4 ${
                  entry.type === 'info'
                    ? 'border-blue-500'
                    : entry.type === 'success'
                    ? 'border-green-500'
                    : entry.type === 'error'
                    ? 'border-red-500'
                    : 'border-yellow-500'
                }`}
              >
                <span className="text-gray-500">[{entry.timestamp}]</span> {entry.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
