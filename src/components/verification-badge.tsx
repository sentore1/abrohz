/**
 * Verification Badge Component
 * Shows database verification status for genetic variants
 */

interface VerificationBadgeProps {
  clinvarVerified?: boolean;
  dbsnpVerified?: boolean;
  clinicalSignificance?: string;
  riskLevel?: 'high' | 'medium' | 'low' | 'unknown';
  requiresCounseling?: boolean;
}

export function VerificationBadge({
  clinvarVerified,
  dbsnpVerified,
  clinicalSignificance,
  riskLevel,
  requiresCounseling
}: VerificationBadgeProps) {
  const fullyVerified = clinvarVerified && dbsnpVerified;
  
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {/* Main verification badge */}
      {fullyVerified && (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-green-100 text-green-800 border border-green-200">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Database Verified
        </span>
      )}
      
      {/* Individual database badges */}
      {clinvarVerified && !fullyVerified && (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-blue-100 text-blue-800 border border-blue-200">
          ClinVar ✓
        </span>
      )}
      
      {dbsnpVerified && !fullyVerified && (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-purple-100 text-purple-800 border border-purple-200">
          dbSNP ✓
        </span>
      )}
      
      {/* Clinical significance badge */}
      {clinicalSignificance && clinicalSignificance !== 'Unknown' && (
        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-md ${
          clinicalSignificance.toLowerCase().includes('pathogenic') && !clinicalSignificance.toLowerCase().includes('likely')
            ? 'bg-red-100 text-red-800 border border-red-200'
            : clinicalSignificance.toLowerCase().includes('likely pathogenic')
            ? 'bg-orange-100 text-orange-800 border border-orange-200'
            : clinicalSignificance.toLowerCase().includes('benign')
            ? 'bg-green-100 text-green-800 border border-green-200'
            : 'bg-gray-100 text-gray-800 border border-gray-200'
        }`}>
          {clinicalSignificance}
        </span>
      )}
      
      {/* Risk level badge */}
      {riskLevel && riskLevel !== 'unknown' && (
        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-md ${
          riskLevel === 'high'
            ? 'bg-red-100 text-red-800 border border-red-200'
            : riskLevel === 'medium'
            ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
            : 'bg-green-100 text-green-800 border border-green-200'
        }`}>
          {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
        </span>
      )}
      
      {/* Counseling recommendation */}
      {requiresCounseling && (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-amber-100 text-amber-800 border border-amber-200">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          Genetic Counselor Recommended
        </span>
      )}
    </div>
  );
}

/**
 * Verification Details Component
 * Shows detailed verification information
 */
interface VerificationDetailsProps {
  conditions?: string[];
  gene?: string;
  chromosome?: string;
  position?: number;
  maf?: number;
  reviewStatus?: string;
  lastEvaluated?: string;
}

export function VerificationDetails({
  conditions,
  gene,
  chromosome,
  position,
  maf,
  reviewStatus,
  lastEvaluated
}: VerificationDetailsProps) {
  if (!conditions && !gene && !reviewStatus) {
    return null;
  }
  
  return (
    <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
      <h4 className="text-sm font-semibold text-blue-900 mb-2">Database Information</h4>
      
      <div className="space-y-1 text-xs text-blue-800">
        {gene && (
          <div>
            <span className="font-medium">Gene:</span> {gene}
            {chromosome && position && (
              <span className="ml-2 text-blue-600">
                (chr{chromosome}:{position.toLocaleString()})
              </span>
            )}
          </div>
        )}
        
        {conditions && conditions.length > 0 && (
          <div>
            <span className="font-medium">Associated Conditions:</span>
            <div className="ml-2 mt-1">
              {conditions.map((condition, index) => (
                <div key={index} className="text-blue-700">• {condition}</div>
              ))}
            </div>
          </div>
        )}
        
        {maf !== undefined && maf !== null && (
          <div>
            <span className="font-medium">Population Frequency:</span> {(maf * 100).toFixed(2)}%
            <span className="ml-2 text-blue-600">
              ({maf >= 0.05 ? 'Common' : maf >= 0.01 ? 'Uncommon' : 'Rare'})
            </span>
          </div>
        )}
        
        {reviewStatus && (
          <div>
            <span className="font-medium">Review Status:</span> {reviewStatus}
          </div>
        )}
        
        {lastEvaluated && lastEvaluated !== 'Unknown' && (
          <div>
            <span className="font-medium">Last Evaluated:</span> {lastEvaluated}
          </div>
        )}
      </div>
    </div>
  );
}
