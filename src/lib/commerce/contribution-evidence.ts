const names = ['netRevenue','landedCost','packagingCost','sellerDeliveryCost','providerFees','returnExposure','acquisitionCost'] as const;
type Basis = 'unknown' | 'caller_reported_observations' | 'includes_estimates';
type Fraction = Readonly<{ numerator: number; denominator: number }>;
export type ContributionSnapshot = Readonly<{ status: 'unknown' | 'calculated'; currency: string | null; contributionMinor: number | null; margin: Fraction | null; basis: Basis; reasons: readonly string[]; evidenceVerified: false; commerciallyValidated: false; actionAuthorization: 'NONE' }>;
const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const result = (status: 'unknown' | 'calculated', currency: string | null, contributionMinor: number | null, margin: Fraction | null, basis: Basis, reasons: string[]): ContributionSnapshot => Object.freeze({status,currency,contributionMinor,margin: margin === null ? null : Object.freeze(margin),basis,reasons:Object.freeze(reasons),evidenceVerified:false,commerciallyValidated:false,actionAuthorization:'NONE'});
export function calculateContribution(input: unknown): ContributionSnapshot {
  const unknown = (reason: string) => result('unknown',null,null,null,'unknown',[reason]);
  if (!object(input) || Object.keys(input).length !== names.length || !Object.keys(input).every(k => (names as readonly string[]).includes(k))) return unknown('INVALID_COMPONENTS');
  let currency: string | null = null;
  let estimated = false;
  const values: bigint[] = [];
  for (const name of names) {
    const component = input[name];
    if (!object(component) || Object.keys(component).length !== 3 || !Object.keys(component).every(k => ['minor','currency','kind'].includes(k)) || !Number.isSafeInteger(component.minor) || (component.minor as number) < 0 || typeof component.currency !== 'string' || !/^[A-Z]{3}$/.test(component.currency) || (component.kind !== 'observed' && component.kind !== 'estimate')) return unknown('INVALID_COMPONENT');
    if (currency !== null && currency !== component.currency) return unknown('CURRENCY_MISMATCH');
    currency = component.currency;
    estimated ||= component.kind === 'estimate';
    values.push(BigInt(component.minor as number));
  }
  const costs = values.slice(1).reduce((sum, n) => sum + n, BigInt(0));
  const contribution = values[0] - costs;
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  if (costs > max || contribution > max || contribution < -max) return unknown('AMOUNT_OVERFLOW');
  const amount = Number(contribution);
  return result('calculated',currency,amount,values[0] === BigInt(0) ? null : {numerator:amount,denominator:Number(values[0])},estimated ? 'includes_estimates' : 'caller_reported_observations',[]);
}
