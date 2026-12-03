/**
 * 完好凭据 - 包装完整性评估核心引擎
 * Integrity Evidence - Package Integrity Assessment Core Engine
 */

(function() {
'use strict';

const PackageTypes = {
  CARDBOARD: { id: 'cardboard', name: '纸箱', baseline: 100 },
  BUBBLE_BAG: { id: 'bubble_bag', name: '气泡袋', baseline: 95 },
  WOVEN_BAG: { id: 'woven_bag', name: '编织袋', baseline: 85 },
  WOODEN_CRATE: { id: 'wooden_crate', name: '木箱', baseline: 100 },
  FOAM_BOX: { id: 'foam_box', name: '泡沫箱', baseline: 90 }
};

const SealStatus = {
  INTACT: { id: 'intact', name: '原封（完整无二次粘贴）', score: 100, tamperRisk: 0 },
  QUESTIONABLE: { id: 'questionable', name: '存疑（胶带重叠/非官方）', score: 60, tamperRisk: 0.4 },
  RESEALED: { id: 'resealed', name: '明显重封（撕开后重贴）', score: 20, tamperRisk: 0.8 },
  NO_SEAL: { id: 'no_seal', name: '无封条', score: 0, tamperRisk: 0.2 }
};

const ContainerCondition = {
  PRISTINE: { id: 'pristine', name: '完好', score: 100, damageRisk: 0 },
  MINOR_DENT: { id: 'minor_dent', name: '轻微磕碰', score: 85, damageRisk: 0.1 },
  CORNER_CRUSHED: { id: 'corner_crushed', name: '边角压扁', score: 70, damageRisk: 0.3 },
  LARGE_TEAR: { id: 'large_tear', name: '大面积撕裂', score: 40, damageRisk: 0.6 },
  SEVERE_DEFORM: { id: 'severe_deform', name: '严重变形', score: 20, damageRisk: 0.8 },
  WATER_DAMAGE: { id: 'water_damage', name: '水湿', score: 30, damageRisk: 0.7 },
  PEST_HOLES: { id: 'pest_holes', name: '虫洞', score: 25, damageRisk: 0.75 }
};

const ShippingDistance = {
  LOCAL: { id: 'local', name: '同城', adjustment: 1.0, expectation: 'pristine' },
  PROVINCIAL: { id: 'provincial', name: '省内', adjustment: 0.95, expectation: 'minor_dent' },
  NATIONAL: { id: 'national', name: '跨省', adjustment: 0.90, expectation: 'minor_dent' },
  INTERNATIONAL: { id: 'international', name: '国际', adjustment: 0.85, expectation: 'corner_crushed' }
};

const ValueTier = {
  LOW: { id: 'low', name: '低价值（<¥100）', min: 0, max: 100, multiplier: 1.0 },
  MEDIUM: { id: 'medium', name: '中价值（¥100-500）', min: 100, max: 500, multiplier: 1.1 },
  HIGH: { id: 'high', name: '高价值（¥500-2000）', min: 500, max: 2000, multiplier: 1.2 },
  VERY_HIGH: { id: 'very_high', name: '极高价值（>¥2000）', min: 2000, max: Infinity, multiplier: 1.3 }
};

const Fragility = {
  NON_FRAGILE: { id: 'non_fragile', name: '非易碎', multiplier: 1.0 },
  SOMEWHAT_FRAGILE: { id: 'somewhat_fragile', name: '较易碎', multiplier: 1.15 },
  VERY_FRAGILE: { id: 'very_fragile', name: '极易碎', multiplier: 1.3 }
};

class IntegrityAssessment {
  constructor(input) {
    this.packageType = input.packageType || 'cardboard';
    this.sealStatus = input.sealStatus || 'intact';
    this.containerCondition = input.containerCondition || 'pristine';
    this.shippingDistance = input.shippingDistance || 'national';
    this.valueTier = input.valueTier || 'medium';
    this.fragility = input.fragility || 'non_fragile';
  }

  /**
   * Calculate seal integrity component (40% weight)
   */
  calculateSealScore() {
    const seal = SealStatus[this.sealStatus.toUpperCase()] || SealStatus.INTACT;
    return {
      rawScore: seal.score,
      weight: 0.4,
      weightedScore: seal.score * 0.4,
      tamperRisk: seal.tamperRisk
    };
  }

  /**
   * Calculate container condition component (35% weight)
   */
  calculateContainerScore() {
    const condition = ContainerCondition[this.containerCondition.toUpperCase()] || ContainerCondition.PRISTINE;
    return {
      rawScore: condition.score,
      weight: 0.35,
      weightedScore: condition.score * 0.35,
      damageRisk: condition.damageRisk
    };
  }

  /**
   * Calculate shipping adjustment (15% weight)
   */
  calculateShippingAdjustment() {
    const distance = ShippingDistance[this.shippingDistance.toUpperCase()] || ShippingDistance.NATIONAL;
    const baseScore = 100;
    const adjustedScore = baseScore * distance.adjustment;
    
    return {
      rawScore: adjustedScore,
      weight: 0.15,
      weightedScore: adjustedScore * 0.15,
      adjustment: distance.adjustment
    };
  }

  /**
   * Calculate value-fragility mismatch penalty (10% weight)
   */
  calculateValueFragilityScore() {
    const value = ValueTier[this.valueTier.toUpperCase()] || ValueTier.MEDIUM;
    const fragility = Fragility[this.fragility.toUpperCase()] || Fragility.NON_FRAGILE;
    
    // High value + high fragility + low integrity = higher penalty
    const sealScore = this.calculateSealScore().rawScore;
    const containerScore = this.calculateContainerScore().rawScore;
    const avgIntegrity = (sealScore + containerScore) / 2;
    
    // Calculate mismatch factor
    const riskMultiplier = value.multiplier * fragility.multiplier;
    let baseScore = 100;
    
    // If integrity is low but value/fragility is high, apply penalty
    if (avgIntegrity < 70 && riskMultiplier > 1.2) {
      const penalty = (1.2 - avgIntegrity / 100) * (riskMultiplier - 1) * 50;
      baseScore = Math.max(0, 100 - penalty);
    }
    
    return {
      rawScore: baseScore,
      weight: 0.1,
      weightedScore: baseScore * 0.1,
      riskMultiplier
    };
  }

  /**
   * Calculate overall integrity score (0-100)
   */
  calculateIntegrityScore() {
    const seal = this.calculateSealScore();
    const container = this.calculateContainerScore();
    const shipping = this.calculateShippingAdjustment();
    const valueFrag = this.calculateValueFragilityScore();
    
    const totalScore = seal.weightedScore + container.weightedScore + 
                       shipping.weightedScore + valueFrag.weightedScore;
    
    return {
      total: Math.round(totalScore * 10) / 10, // Round to 1 decimal
      components: { seal, container, shipping, valueFrag }
    };
  }

  /**
   * Classify risk types
   */
  classifyRisks() {
    const seal = this.calculateSealScore();
    const container = this.calculateContainerScore();
    
    const risks = {
      tampering: {
        level: seal.tamperRisk > 0.5 ? 'high' : seal.tamperRisk > 0.2 ? 'medium' : 'low',
        score: seal.tamperRisk,
        indicators: []
      },
      damage: {
        level: container.damageRisk > 0.6 ? 'high' : container.damageRisk > 0.3 ? 'medium' : 'low',
        score: container.damageRisk,
        indicators: []
      },
      normalWear: {
        acceptable: this.isWearAcceptable()
      }
    };
    
    // Add specific indicators
    if (this.sealStatus === 'resealed') {
      risks.tampering.indicators.push('明显重封，存在拆封后重新包装的痕迹');
    } else if (this.sealStatus === 'questionable') {
      risks.tampering.indicators.push('封条存疑，胶带有重叠或非官方胶带');
    }
    
    if (this.containerCondition === 'large_tear') {
      risks.damage.indicators.push('包装有大面积撕裂，内容物可能受损');
    } else if (this.containerCondition === 'severe_deform') {
      risks.damage.indicators.push('包装严重变形，内部物品可能损坏');
    } else if (this.containerCondition === 'water_damage') {
      risks.damage.indicators.push('包装受潮，电子产品或纸质物品可能受损');
    } else if (this.containerCondition === 'pest_holes') {
      risks.damage.indicators.push('发现虫洞，食品或衣物可能被污染');
    }
    
    return risks;
  }

  /**
   * Check if wear level is acceptable for shipping distance
   */
  isWearAcceptable() {
    const distance = ShippingDistance[this.shippingDistance.toUpperCase()];
    const condition = ContainerCondition[this.containerCondition.toUpperCase()];
    
    // International shipping allows minor damage
    if (this.shippingDistance === 'international' && condition.score >= 70) {
      return true;
    }
    
    // National/provincial allows minor dents
    if ((this.shippingDistance === 'national' || this.shippingDistance === 'provincial') && 
        condition.score >= 85) {
      return true;
    }
    
    // Local expects pristine
    if (this.shippingDistance === 'local' && condition.score >= 100) {
      return true;
    }
    
    return false;
  }

  /**
   * Generate decision recommendation
   */
  getRecommendation() {
    const score = this.calculateIntegrityScore().total;
    const risks = this.classifyRisks();
    const isHighValue = this.valueTier === 'high' || this.valueTier === 'very_high';
    
    let decision = '';
    let actions = [];
    let reasoning = '';
    
    // Check high tampering risk first, regardless of score
    if (risks.tampering.level === 'high' || score < 60) {
      decision = isHighValue ? '必须当面开箱' : '建议拒收或当面验货';
      actions = [
        '录像全程',
        '当面开箱检查',
        '核对物品与订单是否一致',
        '发现问题立即拒收'
      ];
      reasoning = risks.tampering.level === 'high' ? 
        '存在较高篡改风险，必须当面验货' : 
        '包装完整性较差，存在内容物损坏风险';
    } else if (score >= 85 && risks.tampering.level === 'low') {
      decision = '直接接受';
      actions = ['签收快递', '常规验货即可'];
      reasoning = '包装完整性良好，无明显篡改或损坏迹象';
    } else if (score >= 60 && score < 85) {
      decision = '接受但需验货';
      actions = [
        '要求当面验货',
        '拍照记录包装状态',
        '检查内容物完整性',
        '发现问题立即反馈'
      ];
      reasoning = score >= 70 ? '包装完整性尚可，但建议验货确认' : '包装存在一定问题，务必验货后再签收';
    }
    
    // Additional warning for high-value items
    if (isHighValue && score < 70) {
      actions.push('⚠️ 高价值物品，建议全程录像');
    }
    
    return {
      decision,
      actions,
      reasoning,
      riskLevel: score >= 85 ? 'low' : score >= 60 ? 'medium' : 'high'
    };
  }

  /**
   * Generate documentation checklist
   */
  getDocumentationChecklist() {
    const risks = this.classifyRisks();
    const photos = ['包裹整体外观', '封条细节（所有封口处）', '包装六面完整照片'];
    
    if (risks.tampering.level !== 'low') {
      photos.push('重封/异常封条特写');
    }
    
    if (risks.damage.level !== 'low') {
      photos.push('破损部位特写');
      photos.push('开箱全程录像');
    }
    
    const notes = [
      '快递单号',
      '送达时间',
      '快递员姓名/电话'
    ];
    
    if (risks.tampering.level === 'high' || risks.damage.level === 'high') {
      notes.push('异常情况详细描述');
      notes.push('快递员确认签字');
    }
    
    return { photos, notes };
  }

  /**
   * Generate complete assessment report
   */
  generateReport() {
    const integrityScore = this.calculateIntegrityScore();
    const risks = this.classifyRisks();
    const recommendation = this.getRecommendation();
    const documentation = this.getDocumentationChecklist();
    
    return {
      integrityScore: integrityScore.total,
      scoreBreakdown: integrityScore.components,
      risks,
      recommendation,
      documentation,
      metadata: {
        packageType: this.packageType,
        sealStatus: this.sealStatus,
        containerCondition: this.containerCondition,
        shippingDistance: this.shippingDistance,
        valueTier: this.valueTier,
        fragility: this.fragility
      }
    };
  }
}

/**
 * Preset scenarios
 */
const Presets = {
  taobao_daily: {
    name: '淘宝日用品',
    description: '同城快递，纸箱包装，日常用品',
    input: {
      packageType: 'cardboard',
      sealStatus: 'intact',
      containerCondition: 'minor_dent',
      shippingDistance: 'local',
      valueTier: 'medium',
      fragility: 'non_fragile'
    }
  },
  
  international_parcel: {
    name: '国际海淘',
    description: '跨国运输，可能经多次转运',
    input: {
      packageType: 'cardboard',
      sealStatus: 'intact',
      containerCondition: 'corner_crushed',
      shippingDistance: 'international',
      valueTier: 'high',
      fragility: 'somewhat_fragile'
    }
  },
  
  secondhand_platform: {
    name: '二手平台交易',
    description: '个人卖家包装，质量参差',
    input: {
      packageType: 'bubble_bag',
      sealStatus: 'questionable',
      containerCondition: 'pristine',
      shippingDistance: 'provincial',
      valueTier: 'high',
      fragility: 'non_fragile'
    }
  },
  
  fresh_delivery: {
    name: '生鲜外卖',
    description: '泡沫箱配送，时效性强',
    input: {
      packageType: 'foam_box',
      sealStatus: 'no_seal',
      containerCondition: 'pristine',
      shippingDistance: 'local',
      valueTier: 'low',
      fragility: 'non_fragile'
    }
  },
  
  precious_electronics: {
    name: '贵重数码',
    description: '高价值电子产品，木箱加固',
    input: {
      packageType: 'wooden_crate',
      sealStatus: 'intact',
      containerCondition: 'pristine',
      shippingDistance: 'national',
      valueTier: 'very_high',
      fragility: 'very_fragile'
    }
  }
};

/**
 * Default scenario
 */
const DefaultScenario = {
  name: '跨省网购手机',
  description: '中高价值数码产品，纸箱包装，封条存疑',
  input: {
    packageType: 'cardboard',
    sealStatus: 'questionable',
    containerCondition: 'corner_crushed',
    shippingDistance: 'national',
    valueTier: 'very_high',
    fragility: 'somewhat_fragile'
  }
};

// Export for Node.js environment (testing)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    IntegrityAssessment,
    PackageTypes,
    SealStatus,
    ContainerCondition,
    ShippingDistance,
    ValueTier,
    Fragility,
    Presets,
    DefaultScenario
  };
}

// Export for browser environment
if (typeof window !== 'undefined') {
  window.IntegrityCore = {
    IntegrityAssessment,
    PackageTypes,
    SealStatus,
    ContainerCondition,
    ShippingDistance,
    ValueTier,
    Fragility,
    Presets,
    DefaultScenario
  };
}

})(); // End of IIFE wrapper
