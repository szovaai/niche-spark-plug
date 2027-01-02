import { describe,expect,it } from 'vitest';
import { atlasFinancialSummary,type FinancialSummary } from './financial';
describe('Deterministic Atlas financial awareness',()=>{
 it('reports verified values without enabling spending',()=>{const s={available:85,reserved:0,used_this_month:15,limits:[]} as FinancialSummary;expect(atlasFinancialSummary(s)).toBe('85 credits available · 0 reserved · 15 used this month. Automatic spending is locked.');});
 it('distinguishes a business freeze from a workflow pause',()=>{const s={available:80,reserved:20,used_this_month:0,limits:[{scope:'business',frozen:true}]} as FinancialSummary;expect(atlasFinancialSummary(s)).toContain('locked and spending is frozen');});
});
