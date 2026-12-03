/**
 * 完好凭据 - 核心引擎测试套件
 * Integrity Evidence - Core Engine Test Suite
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
  IntegrityAssessment,
  PackageTypes,
  SealStatus,
  ContainerCondition,
  ShippingDistance,
  ValueTier,
  Fragility,
  Presets,
  DefaultScenario
} = require('../core.js');

describe('Seal Score Calculation', () => {
  test('intact seal should score 100', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact'
    });
    const result = assessment.calculateSealScore();
    assert.strictEqual(result.rawScore, 100);
    assert.strictEqual(result.weight, 0.4);
    assert.strictEqual(result.weightedScore, 40);
    assert.strictEqual(result.tamperRisk, 0);
  });

  test('questionable seal should score 60 with medium tamper risk', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'questionable'
    });
    const result = assessment.calculateSealScore();
    assert.strictEqual(result.rawScore, 60);
    assert.strictEqual(result.tamperRisk, 0.4);
  });

  test('resealed should score 20 with high tamper risk', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed'
    });
    const result = assessment.calculateSealScore();
    assert.strictEqual(result.rawScore, 20);
    assert.strictEqual(result.tamperRisk, 0.8);
  });

  test('no seal should score 0', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'no_seal'
    });
    const result = assessment.calculateSealScore();
    assert.strictEqual(result.rawScore, 0);
    assert.strictEqual(result.tamperRisk, 0.2);
  });
});

describe('Container Condition Calculation', () => {
  test('pristine condition should score 100', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'pristine'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 100);
    assert.strictEqual(result.weight, 0.35);
    assert.strictEqual(result.damageRisk, 0);
  });

  test('minor dent should score 85', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'minor_dent'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 85);
    assert.strictEqual(result.damageRisk, 0.1);
  });

  test('corner crushed should score 70', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'corner_crushed'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 70);
    assert.strictEqual(result.damageRisk, 0.3);
  });

  test('large tear should score 40', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'large_tear'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 40);
    assert.strictEqual(result.damageRisk, 0.6);
  });

  test('severe deform should score 20', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'severe_deform'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 20);
    assert.strictEqual(result.damageRisk, 0.8);
  });

  test('water damage should score 30', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'water_damage'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 30);
    assert.strictEqual(result.damageRisk, 0.7);
  });

  test('pest holes should score 25', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'pest_holes'
    });
    const result = assessment.calculateContainerScore();
    assert.strictEqual(result.rawScore, 25);
    assert.strictEqual(result.damageRisk, 0.75);
  });
});

describe('Shipping Distance Adjustment', () => {
  test('local shipping should have no adjustment', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'local'
    });
    const result = assessment.calculateShippingAdjustment();
    assert.strictEqual(result.rawScore, 100);
    assert.strictEqual(result.adjustment, 1.0);
  });

  test('provincial shipping should have 95% adjustment', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'provincial'
    });
    const result = assessment.calculateShippingAdjustment();
    assert.strictEqual(result.rawScore, 95);
    assert.strictEqual(result.adjustment, 0.95);
  });

  test('national shipping should have 90% adjustment', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'national'
    });
    const result = assessment.calculateShippingAdjustment();
    assert.strictEqual(result.rawScore, 90);
    assert.strictEqual(result.adjustment, 0.90);
  });

  test('international shipping should have 85% adjustment', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'international'
    });
    const result = assessment.calculateShippingAdjustment();
    assert.strictEqual(result.rawScore, 85);
    assert.strictEqual(result.adjustment, 0.85);
  });
});

describe('Value-Fragility Mismatch Scoring', () => {
  test('low value + non-fragile + good integrity should score 100', () => {
    const assessment = new IntegrityAssessment({
      valueTier: 'low',
      fragility: 'non_fragile',
      sealStatus: 'intact',
      containerCondition: 'pristine'
    });
    const result = assessment.calculateValueFragilityScore();
    assert.strictEqual(result.rawScore, 100);
  });

  test('high value + fragile + low integrity should apply penalty', () => {
    const assessment = new IntegrityAssessment({
      valueTier: 'very_high',
      fragility: 'very_fragile',
      sealStatus: 'resealed',
      containerCondition: 'large_tear'
    });
    const result = assessment.calculateValueFragilityScore();
    assert.ok(result.rawScore < 100, 'Should apply penalty for high-risk mismatch');
    assert.ok(result.riskMultiplier > 1.2, 'Risk multiplier should be elevated');
  });
});

describe('Overall Integrity Score', () => {
  test('perfect package should score near 100', () => {
    const assessment = new IntegrityAssessment({
      packageType: 'cardboard',
      sealStatus: 'intact',
      containerCondition: 'pristine',
      shippingDistance: 'local',
      valueTier: 'medium',
      fragility: 'non_fragile'
    });
    const result = assessment.calculateIntegrityScore();
    assert.ok(result.total >= 98, `Expected score >= 98, got ${result.total}`);
    assert.ok(result.total <= 100, `Expected score <= 100, got ${result.total}`);
  });

  test('badly damaged package should score low', () => {
    const assessment = new IntegrityAssessment({
      packageType: 'cardboard',
      sealStatus: 'resealed',
      containerCondition: 'severe_deform',
      shippingDistance: 'local',
      valueTier: 'high',
      fragility: 'very_fragile'
    });
    const result = assessment.calculateIntegrityScore();
    assert.ok(result.total < 40, `Expected score < 40 for badly damaged package, got ${result.total}`);
  });

  test('score components should sum to total (accounting for weighting)', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'minor_dent',
      shippingDistance: 'national',
      valueTier: 'medium',
      fragility: 'non_fragile'
    });
    const result = assessment.calculateIntegrityScore();
    const { seal, container, shipping, valueFrag } = result.components;
    
    const computedTotal = seal.weightedScore + container.weightedScore + 
                          shipping.weightedScore + valueFrag.weightedScore;
    
    assert.ok(Math.abs(result.total - computedTotal) < 0.1, 
      `Components should sum to total: ${computedTotal} ≈ ${result.total}`);
  });
});

describe('Risk Classification', () => {
  test('intact seal + pristine container should have low risks', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'pristine'
    });
    const risks = assessment.classifyRisks();
    assert.strictEqual(risks.tampering.level, 'low');
    assert.strictEqual(risks.damage.level, 'low');
  });

  test('resealed should trigger high tampering risk', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed'
    });
    const risks = assessment.classifyRisks();
    assert.strictEqual(risks.tampering.level, 'high');
    assert.ok(risks.tampering.indicators.length > 0, 'Should have tampering indicators');
  });

  test('severe deform should trigger high damage risk', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'severe_deform'
    });
    const risks = assessment.classifyRisks();
    assert.strictEqual(risks.damage.level, 'high');
    assert.ok(risks.damage.indicators.length > 0, 'Should have damage indicators');
  });

  test('water damage should be flagged with specific indicator', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'water_damage'
    });
    const risks = assessment.classifyRisks();
    assert.ok(risks.damage.indicators.some(ind => ind.includes('受潮')), 
      'Should mention water damage');
  });

  test('pest holes should be flagged with contamination warning', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'pest_holes'
    });
    const risks = assessment.classifyRisks();
    assert.ok(risks.damage.indicators.some(ind => ind.includes('虫洞')), 
      'Should mention pest contamination');
  });
});

describe('Normal Wear Acceptability', () => {
  test('international shipment with minor damage should be acceptable', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'international',
      containerCondition: 'corner_crushed'
    });
    assert.strictEqual(assessment.isWearAcceptable(), true);
  });

  test('local shipment with damage should not be acceptable', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'local',
      containerCondition: 'corner_crushed'
    });
    assert.strictEqual(assessment.isWearAcceptable(), false);
  });

  test('national shipment with minor dent should be acceptable', () => {
    const assessment = new IntegrityAssessment({
      shippingDistance: 'national',
      containerCondition: 'minor_dent'
    });
    assert.strictEqual(assessment.isWearAcceptable(), true);
  });
});

describe('Decision Recommendations', () => {
  test('high score with low risk should recommend direct acceptance', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'pristine',
      shippingDistance: 'local',
      valueTier: 'medium',
      fragility: 'non_fragile'
    });
    const rec = assessment.getRecommendation();
    assert.strictEqual(rec.decision, '直接接受');
    assert.strictEqual(rec.riskLevel, 'low');
  });

  test('medium score should recommend acceptance with verification', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'questionable',
      containerCondition: 'minor_dent',
      shippingDistance: 'national',
      valueTier: 'medium',
      fragility: 'non_fragile'
    });
    const rec = assessment.getRecommendation();
    // questionable seal (60*0.4=24) + minor_dent (85*0.35=29.75) + national (90*0.15=13.5) + valueFrag (10) ≈ 77
    assert.strictEqual(rec.decision, '接受但需验货');
    assert.ok(rec.actions.includes('要求当面验货'));
  });

  test('low score should recommend refusal or on-site inspection', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed',
      containerCondition: 'large_tear',
      shippingDistance: 'local',
      valueTier: 'medium',
      fragility: 'non_fragile'
    });
    const rec = assessment.getRecommendation();
    assert.ok(rec.decision.includes('拒收') || rec.decision.includes('当面'));
    assert.strictEqual(rec.riskLevel, 'high');
  });

  test('high value item with moderate damage should require on-site inspection', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'questionable',
      containerCondition: 'corner_crushed',
      shippingDistance: 'national',
      valueTier: 'very_high',
      fragility: 'very_fragile'
    });
    const rec = assessment.getRecommendation();
    assert.ok(rec.actions.some(a => a.includes('录像') || a.includes('当面')));
  });

  test('high tampering risk should trigger mandatory inspection', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed',
      containerCondition: 'pristine',
      valueTier: 'high'
    });
    const rec = assessment.getRecommendation();
    assert.ok(rec.reasoning.includes('篡改'));
  });
});

describe('Documentation Checklist', () => {
  test('low risk package should have basic photo requirements', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'pristine'
    });
    const doc = assessment.getDocumentationChecklist();
    assert.ok(doc.photos.length >= 3, 'Should have at least 3 basic photos');
    assert.ok(doc.photos.includes('包裹整体外观'));
  });

  test('high tampering risk should require seal photos', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed'
    });
    const doc = assessment.getDocumentationChecklist();
    assert.ok(doc.photos.some(p => p.includes('重封') || p.includes('异常')));
  });

  test('high damage risk should require damage photos and video', () => {
    const assessment = new IntegrityAssessment({
      containerCondition: 'severe_deform'
    });
    const doc = assessment.getDocumentationChecklist();
    assert.ok(doc.photos.some(p => p.includes('破损')));
    assert.ok(doc.photos.some(p => p.includes('录像')));
  });

  test('high risk should require additional notes', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed',
      containerCondition: 'large_tear'
    });
    const doc = assessment.getDocumentationChecklist();
    assert.ok(doc.notes.some(n => n.includes('异常情况')));
  });
});

describe('Complete Report Generation', () => {
  test('report should contain all required sections', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'minor_dent'
    });
    const report = assessment.generateReport();
    
    assert.ok('integrityScore' in report);
    assert.ok('scoreBreakdown' in report);
    assert.ok('risks' in report);
    assert.ok('recommendation' in report);
    assert.ok('documentation' in report);
    assert.ok('metadata' in report);
  });

  test('report integrity score should be a number between 0-100', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'questionable',
      containerCondition: 'corner_crushed'
    });
    const report = assessment.generateReport();
    
    assert.ok(typeof report.integrityScore === 'number');
    assert.ok(report.integrityScore >= 0);
    assert.ok(report.integrityScore <= 100);
  });

  test('report metadata should match input', () => {
    const input = {
      packageType: 'cardboard',
      sealStatus: 'intact',
      containerCondition: 'pristine',
      shippingDistance: 'national',
      valueTier: 'high',
      fragility: 'somewhat_fragile'
    };
    const assessment = new IntegrityAssessment(input);
    const report = assessment.generateReport();
    
    assert.strictEqual(report.metadata.packageType, 'cardboard');
    assert.strictEqual(report.metadata.sealStatus, 'intact');
    assert.strictEqual(report.metadata.containerCondition, 'pristine');
    assert.strictEqual(report.metadata.valueTier, 'high');
  });
});

describe('Preset Scenarios', () => {
  test('taobao_daily preset should produce valid report', () => {
    const assessment = new IntegrityAssessment(Presets.taobao_daily.input);
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore >= 80, 'Taobao daily should have good integrity');
    assert.strictEqual(report.recommendation.riskLevel, 'low');
  });

  test('international_parcel preset should handle expected wear', () => {
    const assessment = new IntegrityAssessment(Presets.international_parcel.input);
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore >= 65, 'International parcel should handle minor damage');
    assert.ok(report.risks.normalWear.acceptable, 'Corner crushing should be acceptable for international');
  });

  test('secondhand_platform preset should flag questionable seal', () => {
    const assessment = new IntegrityAssessment(Presets.secondhand_platform.input);
    const report = assessment.generateReport();
    
    assert.strictEqual(report.risks.tampering.level, 'medium');
    assert.ok(report.recommendation.decision.includes('验货'));
  });

  test('fresh_delivery preset should handle no-seal scenario', () => {
    const assessment = new IntegrityAssessment(Presets.fresh_delivery.input);
    const report = assessment.generateReport();
    
    // Fresh delivery without seal is acceptable if container is intact
    assert.ok(report.integrityScore >= 55, 'Fresh delivery without seal should be minimally acceptable');
  });

  test('precious_electronics preset should have high standards', () => {
    const assessment = new IntegrityAssessment(Presets.precious_electronics.input);
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore >= 90, 'Precious electronics should score very high');
    assert.strictEqual(report.recommendation.riskLevel, 'low');
  });

  test('all presets should generate valid reports', () => {
    Object.values(Presets).forEach(preset => {
      const assessment = new IntegrityAssessment(preset.input);
      const report = assessment.generateReport();
      
      assert.ok(typeof report.integrityScore === 'number');
      assert.ok(report.integrityScore >= 0 && report.integrityScore <= 100);
      assert.ok(report.recommendation.decision);
      assert.ok(Array.isArray(report.recommendation.actions));
    });
  });
});

describe('Default Scenario', () => {
  test('default scenario should match specification', () => {
    const assessment = new IntegrityAssessment(DefaultScenario.input);
    const report = assessment.generateReport();
    
    // Default: 跨省网购手机, 封条存疑, 边角压扁
    assert.strictEqual(report.metadata.sealStatus, 'questionable');
    assert.strictEqual(report.metadata.containerCondition, 'corner_crushed');
    assert.strictEqual(report.metadata.valueTier, 'very_high');
    
    // Should trigger medium risk due to questionable seal + high value
    assert.ok(report.integrityScore >= 55 && report.integrityScore <= 75, 
      `Expected score 55-75, got ${report.integrityScore}`);
    assert.ok(report.recommendation.decision.includes('验货') || 
              report.recommendation.decision.includes('当面'));
  });

  test('default scenario should recommend on-site inspection', () => {
    const assessment = new IntegrityAssessment(DefaultScenario.input);
    const rec = assessment.getRecommendation();
    
    assert.ok(rec.actions.some(a => a.includes('当面') || a.includes('录像')));
  });
});

describe('Edge Cases and Boundaries', () => {
  test('should handle missing parameters with defaults', () => {
    const assessment = new IntegrityAssessment({});
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore);
    assert.ok(report.recommendation);
  });

  test('should handle case-insensitive input', () => {
    const assessment1 = new IntegrityAssessment({ sealStatus: 'INTACT' });
    const assessment2 = new IntegrityAssessment({ sealStatus: 'intact' });
    
    const score1 = assessment1.calculateIntegrityScore().total;
    const score2 = assessment2.calculateIntegrityScore().total;
    
    assert.strictEqual(score1, score2);
  });

  test('worst possible combination should score very low', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'resealed',
      containerCondition: 'severe_deform',
      shippingDistance: 'local',
      valueTier: 'very_high',
      fragility: 'very_fragile'
    });
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore < 40, `Worst case should score < 40, got ${report.integrityScore}`);
    assert.strictEqual(report.recommendation.riskLevel, 'high');
  });

  test('best possible combination should score very high', () => {
    const assessment = new IntegrityAssessment({
      sealStatus: 'intact',
      containerCondition: 'pristine',
      shippingDistance: 'local',
      valueTier: 'low',
      fragility: 'non_fragile'
    });
    const report = assessment.generateReport();
    
    assert.ok(report.integrityScore >= 95, `Best case should score >= 95, got ${report.integrityScore}`);
    assert.strictEqual(report.recommendation.riskLevel, 'low');
  });
});

describe('Mathematical Properties', () => {
  test('score should decrease monotonically with worse conditions', () => {
    const conditions = ['pristine', 'minor_dent', 'corner_crushed', 'large_tear', 'severe_deform'];
    let prevScore = 100;
    
    conditions.forEach(condition => {
      const assessment = new IntegrityAssessment({
        sealStatus: 'intact',
        containerCondition: condition
      });
      const score = assessment.calculateIntegrityScore().total;
      
      assert.ok(score <= prevScore, 
        `Score should decrease: ${condition} scored ${score} but previous was ${prevScore}`);
      prevScore = score;
    });
  });

  test('score should decrease monotonically with worse seals', () => {
    const seals = ['intact', 'questionable', 'resealed', 'no_seal'];
    let prevScore = 100;
    
    seals.forEach(seal => {
      const assessment = new IntegrityAssessment({
        sealStatus: seal,
        containerCondition: 'pristine'
      });
      const score = assessment.calculateIntegrityScore().total;
      
      assert.ok(score <= prevScore, 
        `Score should decrease: ${seal} scored ${score} but previous was ${prevScore}`);
      prevScore = score;
    });
  });

  test('component weights should sum to 1.0', () => {
    const assessment = new IntegrityAssessment({});
    const seal = assessment.calculateSealScore();
    const container = assessment.calculateContainerScore();
    const shipping = assessment.calculateShippingAdjustment();
    const valueFrag = assessment.calculateValueFragilityScore();
    
    const totalWeight = seal.weight + container.weight + shipping.weight + valueFrag.weight;
    assert.ok(Math.abs(totalWeight - 1.0) < 0.001, 
      `Weights should sum to 1.0, got ${totalWeight}`);
  });
});
