import { OpenAI } from 'openai';
import PdfParse from 'pdf-parse';
import XLSX from 'xlsx';
import fs from 'fs'
fs.promises;

// class AIService {
//     constructor () {
//         this.openai = new OpenAI({
//             apiKey:process.env.OPENAI_API_KEY
//         });
//     }

//     async extractBidDataFromDocument(fileBuffer, fileType, tenderItems) {
//         try {
//             let extractedText = '';

//             if (fileBuffer.includes('pdf')){
//                 const pdfData = await PdfParse(fileBuffer);
//                 extractedText = pdfData.text;

//             } else if(fileType.includes('excel') || fileType.includes('spreadsheet')){
//                 const workbook = XLSX.read(fileBuffer, {type:'buffer'});
//                 const sheet = workbook.SheetNames[0];
//                 extractedText = XLSX.utils.sheet_to_csv(sheet);
//             }
//             const prompt = `
//             You are a hospital procurement AI. Extract line items from this bid document.
//             Tender Items Reference: ${JSON.stringify(tenderItems, null, 2)}

//             Document Content: ${extractedText.substring(0, 10000)}

//             Extract the following for each matching tender item:
//             - itemCode (match from tender)
//             - unitPrice (number)
//             - manufacturer name
//             - country of origin
//             - delivery days
//             - FDA/CE numbers if mentioned

//             Return ONLY valid JSON array format:
//             [{"itemCode": "XXX", "unitPrice": 100, "manufacturer": "ABC Corp", ...}]
//             `;

//             const compilation = await this.openai.chat.completions.create({
//                 model:"gpt-4-turbo-preview",
//                 messages:[
//                     {
//                         role:"system", content:"You are a precise data extraction AI for medical procurement"
//                     },
//                     {role:"user", content:prompt}
//                 ],
//                 temperature:0.1,
//                 response_format:{type:"json_object"}
//             });
//             return JSON.parse(compilation.choices[0].message.content);
//         } catch (error) {
//             console.error('AI Extraction Error:', error);
//             throw new Error("Failed to extract bid data");
//         }
//     };

//     async verifyRegulatoryCompliance(bidItem, tenderRequirements){
//   try {
//     const prompt = `
//       As a medical device regulatory expert, analyze this bid:
      
//       Tender Requirements:
//       - FDA Class: ${tenderRequirements.fdaClass || 'N/A'}
//       - CE Mark Required: ${tenderRequirements.ceMarkRequired ? 'Yes' : 'No'}
//       - ISO Standards: ${Array.isArray(tenderRequirements.isoStandard) ? tenderRequirements.isoStandard.join(', ') : (tenderRequirements.isoStandard || 'None')}
      
//       Bidder Information:
//       - FDA Registration: ${bidItem.regulatoryInfo?.fdaRegistration || 'Not Provided'}
//       - CE Mark: ${bidItem.regulatoryInfo?.ceMarkNumber || 'Not Provided'}
//       - Certificates: ${Array.isArray(bidItem.regulatoryInfo?.isoCertificates) ? bidItem.regulatoryInfo.isoCertificates.join(', ') : (bidItem.regulatoryInfo?.isoCertificates || 'None')}
//       - Manufacturer: ${bidItem.manufacturer?.name || 'Unknown'}
      
//       Return JSON with:
//       {
//         "compliant": boolean,
//         "confidence": 0-100,
//         "issues": ["list of compliance gaps"],
//         "requiresClarification": boolean,
//         "riskLevel": "LOW|MEDIUM|HIGH"
//       }
//     `;

//     // For now, return a simulated response instead of calling OpenAI
//     // This prevents errors when OpenAI API key is not configured
//     const hasFDA = bidItem.regulatoryInfo?.fdaRegistration && bidItem.regulatoryInfo.fdaRegistration !== 'N/A';
//     const hasCE = bidItem.regulatoryInfo?.ceMarkNumber && bidItem.regulatoryInfo.ceMarkNumber !== 'N/A';
//     const hasISO = Array.isArray(bidItem.regulatoryInfo?.isoCertificates) && bidItem.regulatoryInfo.isoCertificates.length > 0;
    
//     const issues = [];
//     if (!hasFDA && tenderRequirements.fdaClass !== 'NOT_APPLICABLE') {
//       issues.push('FDA registration not provided');
//     }
//     if (tenderRequirements.ceMarkRequired && !hasCE) {
//       issues.push('CE Mark certification not provided');
//     }
//     if (tenderRequirements.isoStandard?.length > 0 && !hasISO) {
//       issues.push('ISO certifications not provided');
//     }
    
//     const compliant = issues.length === 0;
//     const confidence = compliant ? 95 : Math.max(30, 100 - issues.length * 25);
    
//     return {
//       compliant,
//       confidence,
//       issues,
//       requiresClarification: issues.length > 0 && issues.length <= 2,
//       riskLevel: issues.length === 0 ? 'LOW' : issues.length <= 2 ? 'MEDIUM' : 'HIGH'
//     };

//   } catch (error) {
//     console.error('verifyRegulatoryCompliance error:', error);
//     // Return default response on error
//     return {
//       compliant: true,
//       confidence: 50,
//       issues: ['Unable to verify compliance - manual review required'],
//       requiresClarification: true,
//       riskLevel: 'MEDIUM'
//     };
//   }
// };  
//     // Check shelf life compliance
// async checkShelfLifeCompliance (manufacturingDate, expiryDate, minRequiredMonths) {
//   try {
//     const mfgDate = new Date(manufacturingDate);
//     const expDate = new Date(expiryDate);
//     const today = new Date();
    
//     const totalShelfLifeMonths = (expDate - mfgDate) / (1000 * 60 * 60 * 24 * 30);
//     const remainingMonths = (expDate - today) / (1000 * 60 * 60 * 24 * 30);
//     const remainingPercent = totalShelfLifeMonths > 0 ? (remainingMonths / totalShelfLifeMonths) * 100 : 0;
    
//     return {
//       totalShelfLifeMonths: Math.round(totalShelfLifeMonths * 10) / 10,
//       remainingMonths: Math.round(remainingMonths * 10) / 10,
//       remainingPercent: Math.round(remainingPercent * 10) / 10,
//       compliant: remainingMonths >= minRequiredMonths && remainingPercent >= 75
//     };
//   } catch (error) {
//     console.error('checkShelfLifeCompliance error:', error);
//     return {
//       totalShelfLifeMonths: 0,
//       remainingMonths: 0,
//       remainingPercent: 0,
//       compliant: false
//     };
//   }
// };

// // Check item equivalency
// async checkItemEquivalency  (tenderSpec, bidderSpec) {
//   try {
//     // Simple comparison - in production, use AI
//     const tenderLower = (tenderSpec || '').toLowerCase();
//     const bidderLower = (bidderSpec || '').toLowerCase();
    
//     // Check for keyword matches
//     const keywords = tenderLower.split(/\s+/).filter(w => w.length > 3);
//     const matchedKeywords = keywords.filter(kw => bidderLower.includes(kw));
//     const matchPercentage = keywords.length > 0 
//       ? (matchedKeywords.length / keywords.length) * 100 
//       : 50;
    
//     return {
//       isEquivalent: matchPercentage >= 70,
//       matchPercentage: Math.round(matchPercentage),
//       criticalDifferences: matchPercentage < 70 ? ['Specifications differ significantly'] : [],
//       minorDifferences: matchPercentage >= 70 && matchPercentage < 90 ? ['Minor specification differences'] : [],
//       explanation: matchPercentage >= 90 ? 'Specifications closely match' : 
//                    matchPercentage >= 70 ? 'Specifications are similar with minor differences' :
//                    'Specifications differ significantly'
//     };
//   } catch (error) {
//     console.error('checkItemEquivalency error:', error);
//     return {
//       isEquivalent: true,
//       matchPercentage: 50,
//       criticalDifferences: [],
//       minorDifferences: ['Unable to verify - manual review required'],
//       explanation: 'Automatic verification failed'
//     };
//   }
// };

// // Generate bid summary
// async generateBidSummary (bid, tender) {
//   try {
//     const totalBudget = tender.budget?.totalEstimated || 0;
//     const savings = totalBudget - bid.totalBidValue;
//     const savingsPercent = totalBudget > 0 ? (savings / totalBudget) * 100 : 0;
    
//     const compliantItems = bid.lineItems?.filter(item => item.technicalSpecs?.compliesWithTender).length || 0;
//     const totalItems = bid.lineItems?.length || 1;
//     const complianceRate = (compliantItems / totalItems) * 100;
    
//     let riskLevel = 'LOW';
//     let recommendation = 'SHORTLIST';
    
//     if (complianceRate < 70) {
//       riskLevel = 'HIGH';
//       recommendation = 'REQUEST_CLARIFICATION';
//     } else if (complianceRate < 85) {
//       riskLevel = 'MEDIUM';
//       recommendation = 'REVIEW';
//     }
    
//     const summary = `Bid from ${bid.bidder?.companyName || 'Unknown'} for ${tender.title}. ` +
//       `Total value: $${bid.totalBidValue?.toLocaleString()}. ` +
//       `${compliantItems}/${totalItems} items compliant (${complianceRate.toFixed(0)}%). ` +
//       (savings > 0 ? `Potential savings of $${savings.toLocaleString()} (${savingsPercent.toFixed(1)}% below budget).` : 'At or above budget.');
    
//     return {
//       summary,
//       strengths: [
//         complianceRate >= 80 ? 'High compliance rate' : null,
//         savings > 0 ? 'Competitive pricing' : null,
//       ].filter(Boolean),
//       weaknesses: [
//         complianceRate < 80 ? 'Some items non-compliant' : null,
//         savings <= 0 ? 'Pricing at or above budget' : null,
//       ].filter(Boolean),
//       riskLevel,
//       recommendation,
//       recommendationReason: `Based on ${complianceRate.toFixed(0)}% compliance rate and pricing analysis.`,
//       complianceFlags: bid.lineItems
//         ?.filter(item => !item.technicalSpecs?.compliesWithTender)
//         ?.map(item => ({
//           item: item.itemName,
//           issue: 'Non-compliant with tender specifications',
//           severity: 'WARNING'
//         })) || [],
//       equivalencyAnalysis: bid.lineItems?.map(item => ({
//         tenderItem: item.itemName,
//         bidderItem: item.manufacturer?.name || 'Unknown',
//         matchPercentage: item.technicalSpecs?.equivalencyScore || 100,
//         notes: item.technicalSpecs?.compliesWithTender ? 'Compliant' : 'Needs review'
//       })) || [],
//       financialAnalysis: {
//         priceCompetitiveness: savingsPercent > 0 ? Math.min(100, 80 + savingsPercent) : Math.max(20, 80 + savingsPercent),
//         marketComparison: savingsPercent > 10 ? 'BELOW_AVERAGE' : savingsPercent > -5 ? 'AVERAGE' : 'ABOVE_AVERAGE',
//         tco: bid.totalBidValue * 1.2 // Estimated TCO with maintenance
//       },
//       generatedAt: new Date()
//     };
//   } catch (error) {
//     console.error('generateBidSummary error:', error);
//     return {
//       summary: 'AI analysis unavailable',
//       strengths: [],
//       weaknesses: ['Unable to generate analysis'],
//       riskLevel: 'MEDIUM',
//       recommendation: 'REVIEW',
//       generatedAt: new Date()
//     };
//   }
// };
    
//     //   Calculate Total Cost of Ownership for medical devices
//     async calculateTCO(bidItem, hospitalUsageData) {
//         const prompt = `
//         Calculate 5-year Total cost of Ownership for this medical device:

//         Purschase Price: $${bidItem.unitPrice}
//         Quantity: ${bidItem.quantity}
//         Warranty: ${bidItem.quantityMetrics?.warrantyMonths || 12} months

//         Additional Costs to consider:
//         - Sterilization processong (if reusable): $15 per cycle
//         - Annual maintanance contract: typically 10% of purchase price
//         - Training required: ${bidItem.technicalSpeces?.requiresTraining ? 'Yes':'No'}
//         - Consumables needed: ${bidItem.technicalSpeces?.consumablesRequired || 'None'}

//         Hospital Annual Usage: ${hospitalUsageData?.annualProcedures || 500} procedures

//         Return JSON with 5-year TCO breakdown:

//         {
//         "initialPurchase": number,
//         "maintenanceCost": number,
//         "consumablesCost": number,
//         "trainingCost": number,
//         "sterilizationCost": number,
//         "totalTCO": number,
//         "costPerProcedure": number,
//         "comparisonWithMarket": "BELOW_AVERAGE|AVERAGE|ABOVE_AVERAGE"
//         }
//         `;

//         const completion = await this.openai.chat.completions.create({
//            model: "gpt-4-turbo-preview",
//             messages: [
//                 { role: "system", content: "You are a healthcare financial analyst." },
//                 { role: "user", content: prompt }
//             ],
//         temperature: 0.2,
//         response_format: { type: "json_object" } 
//         })
//           return JSON.parse(completion.choices[0].message.content);
//     }
// }

/**
 * AI Services for Hospital Procurement System
 * Uses logic-based analysis instead of external AI APIs
 * Can be upgraded to use OpenAI when API key is available
 */

class AIService {
  
  /**
   * Check shelf life compliance
   */
  async checkShelfLifeCompliance(manufacturingDate, expiryDate, minRequiredMonths) {
    try {
      const mfgDate = new Date(manufacturingDate);
      const expDate = new Date(expiryDate);
      const today = new Date();
      
      const totalShelfLifeMonths = (expDate - mfgDate) / (1000 * 60 * 60 * 24 * 30);
      const remainingMonths = (expDate - today) / (1000 * 60 * 60 * 24 * 30);
      const remainingPercent = totalShelfLifeMonths > 0 ? (remainingMonths / totalShelfLifeMonths) * 100 : 0;
      
      return {
        totalShelfLifeMonths: Math.round(totalShelfLifeMonths * 10) / 10,
        remainingMonths: Math.round(remainingMonths * 10) / 10,
        remainingPercent: Math.round(remainingPercent * 10) / 10,
        compliant: remainingMonths >= minRequiredMonths && remainingPercent >= 75
      };
    } catch (error) {
      console.error('Shelf life check error:', error);
      return { totalShelfLifeMonths: 0, remainingMonths: 0, remainingPercent: 0, compliant: false };
    }
  }

  /**
   * Verify regulatory compliance
   */
  async verifyRegulatoryCompliance(bidItem, tenderRequirements) {
    try {
      const hasFDA = bidItem?.regulatoryInfo?.fdaRegistration && 
                     bidItem.regulatoryInfo.fdaRegistration !== 'N/A' &&
                     bidItem.regulatoryInfo.fdaRegistration !== 'Not Provided';
      
      const hasCE = bidItem?.regulatoryInfo?.ceMarkNumber && 
                    bidItem.regulatoryInfo.ceMarkNumber !== 'N/A' &&
                    bidItem.regulatoryInfo.ceMarkNumber !== 'Not Provided';
      
      const bidderCertificates = Array.isArray(bidItem?.regulatoryInfo?.isoCertificates) 
        ? bidItem.regulatoryInfo.isoCertificates 
        : [];
      
      const requiredStandards = Array.isArray(tenderRequirements?.isoStandard) 
        ? tenderRequirements.isoStandard 
        : [];
      
      const issues = [];
      
      // Check FDA registration
      if (tenderRequirements?.fdaClass && 
          tenderRequirements.fdaClass !== 'NOT_APPLICABLE' && 
          !hasFDA) {
        issues.push('FDA registration not provided');
      }
      
      // Check CE Mark
      if (tenderRequirements?.ceMarkRequired && !hasCE) {
        issues.push('CE Mark certification not provided');
      }
      
      // Check ISO standards
      if (requiredStandards.length > 0) {
        const missingStandards = requiredStandards.filter(
          std => !bidderCertificates.some(cert => cert.includes(std))
        );
        if (missingStandards.length > 0) {
          issues.push(`Missing ISO certifications: ${missingStandards.join(', ')}`);
        }
      }
      
      const compliant = issues.length === 0;
      
      return {
        compliant,
        confidence: compliant ? 95 : Math.max(30, 100 - issues.length * 25),
        issues,
        requiresClarification: issues.length > 0 && issues.length <= 2,
        riskLevel: issues.length === 0 ? 'LOW' : issues.length <= 2 ? 'MEDIUM' : 'HIGH'
      };
    } catch (error) {
      console.error('Regulatory compliance error:', error);
      return { compliant: true, confidence: 50, issues: ['Verification error'], requiresClarification: true, riskLevel: 'MEDIUM' };
    }
  }

  /**
   * Check item equivalency
   */
  async checkItemEquivalency(tenderSpec, bidderSpec) {
    try {
      const tenderLower = (tenderSpec || '').toLowerCase();
      const bidderLower = (bidderSpec || '').toLowerCase();
      
      if (!tenderLower || !bidderLower) {
        return { isEquivalent: false, matchPercentage: 30, criticalDifferences: ['Specifications not provided'], minorDifferences: [], explanation: 'Missing specifications' };
      }
      
      // Extract keywords
      const tenderWords = tenderLower.split(/[\s,;]+/).filter(w => w.length > 3);
      const bidderWords = bidderLower.split(/[\s,;]+/).filter(w => w.length > 3);
      
      if (tenderWords.length === 0) {
        return { isEquivalent: true, matchPercentage: 80, criticalDifferences: [], minorDifferences: [], explanation: 'Unable to compare' };
      }
      
      const matchedWords = tenderWords.filter(w => bidderWords.includes(w));
      const matchPercentage = Math.round((matchedWords.length / tenderWords.length) * 100);
      
      return {
        isEquivalent: matchPercentage >= 60,
        matchPercentage,
        criticalDifferences: matchPercentage < 60 ? ['Specifications differ significantly'] : [],
        minorDifferences: matchPercentage >= 60 && matchPercentage < 85 ? ['Minor specification differences'] : [],
        explanation: matchPercentage >= 85 ? 'Specifications closely match' : 
                     matchPercentage >= 60 ? 'Specifications are similar' : 'Specifications differ'
      };
    } catch (error) {
      console.error('Equivalency check error:', error);
      return { isEquivalent: true, matchPercentage: 70, criticalDifferences: [], minorDifferences: ['Verification error'], explanation: 'Unable to verify' };
    }
  }

  /**
   * Generate bid summary
   */
  async generateBidSummary(bid, tender) {
    try {
      const totalBudget = tender?.budget?.totalEstimated || tender?.totalEstimatedValue || 0;
      const savings = totalBudget - (bid.totalBidValue || 0);
      const savingsPercent = totalBudget > 0 ? (savings / totalBudget) * 100 : 0;
      
      const compliantItems = bid.lineItems?.filter(item => item.technicalSpecs?.compliesWithTender).length || 0;
      const totalItems = bid.lineItems?.length || 1;
      const complianceRate = (compliantItems / totalItems) * 100;
      
      let riskLevel = 'LOW';
      let recommendation = 'SHORTLIST';
      
      if (complianceRate < 50) {
        riskLevel = 'HIGH';
        recommendation = 'REJECT';
      } else if (complianceRate < 70) {
        riskLevel = 'MEDIUM';
        recommendation = 'REQUEST_CLARIFICATION';
      } else if (complianceRate < 85) {
        riskLevel = 'MEDIUM';
        recommendation = 'REVIEW';
      }
      
      const strengths = [];
      const weaknesses = [];
      
      if (complianceRate >= 85) strengths.push(`High compliance rate (${complianceRate.toFixed(0)}%)`);
      if (savings > 0) strengths.push(`Competitive pricing (${savingsPercent.toFixed(1)}% below budget)`);
      if (bid.lineItems?.every(i => i.regulatoryInfo?.fdaRegistration)) strengths.push('FDA registered for all items');
      
      if (complianceRate < 85) weaknesses.push(`${totalItems - compliantItems} items not fully compliant`);
      if (savings < 0) weaknesses.push(`Pricing ${Math.abs(savingsPercent).toFixed(1)}% above budget`);
      if (bid.lineItems?.some(i => !i.regulatoryInfo?.fdaRegistration)) weaknesses.push('Missing FDA registrations');
      
      const summary = [
        `Bid for "${tender?.title || 'Unknown Tender'}"`,
        `Total Value: $${(bid.totalBidValue || 0).toLocaleString()}`,
        `Compliance: ${compliantItems}/${totalItems} items (${complianceRate.toFixed(0)}%)`,
        savings !== 0 ? `${savings > 0 ? 'Savings' : 'Over budget by'}: $${Math.abs(savings).toLocaleString()} (${Math.abs(savingsPercent).toFixed(1)}%)` : 'At budget'
      ].join('. ') + '.';
      
      return {
        summary,
        strengths: strengths.length > 0 ? strengths : ['Bid submitted for evaluation'],
        weaknesses: weaknesses.length > 0 ? weaknesses : ['No significant weaknesses identified'],
        riskLevel,
        recommendation,
        recommendationReason: `Based on ${complianceRate.toFixed(0)}% compliance and ${savingsPercent.toFixed(1)}% ${savings >= 0 ? 'savings' : 'over budget'}.`,
        complianceFlags: bid.lineItems
          ?.filter(item => !item.technicalSpecs?.compliesWithTender)
          ?.map(item => ({
            item: item.itemName || 'Unknown Item',
            issue: 'Non-compliant with specifications',
            severity: (item.technicalSpecs?.equivalencyScore || 0) > 70 ? 'WARNING' : 'CRITICAL'
          })) || [],
        equivalencyAnalysis: bid.lineItems?.map(item => ({
          tenderItem: item.itemName || 'Unknown',
          bidderItem: item.manufacturer?.name || 'Unknown',
          matchPercentage: item.technicalSpecs?.equivalencyScore || 100,
          notes: item.technicalSpecs?.compliesWithTender ? 'Compliant' : 'Needs review'
        })) || [],
        financialAnalysis: {
          priceCompetitiveness: Math.max(20, Math.min(100, 80 + savingsPercent)),
          marketComparison: savingsPercent > 10 ? 'BELOW_AVERAGE' : savingsPercent > -5 ? 'AVERAGE' : 'ABOVE_AVERAGE',
          tco: (bid.totalBidValue || 0) * 1.15
        },
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Bid summary error:', error);
      return {
        summary: 'AI analysis temporarily unavailable. Manual review required.',
        strengths: [],
        weaknesses: ['Analysis generation failed'],
        riskLevel: 'MEDIUM',
        recommendation: 'REVIEW',
        generatedAt: new Date().toISOString()
      };
    }
  }

  /**
   * Extract bid data from document (Excel/PDF)
   */
  async extractBidDataFromDocument(fileBuffer, fileType, tenderItems) {
    try {
      // Placeholder - implement actual document parsing
      console.log(`Document parsing requested for ${fileType}`);
      return tenderItems?.map(item => ({
        itemCode: item.itemCode,
        unitPrice: 0,
        manufacturer: 'To be determined',
        countryOfOrigin: 'N/A',
        deliveryDays: 30
      })) || [];
    } catch (error) {
      console.error('Document extraction error:', error);
      return [];
    }
  }

  /**
   * Calculate Total Cost of Ownership
   */
  async calculateTCO(bidItem, hospitalUsageData) {
    try {
      const unitPrice = bidItem?.unitPrice || 0;
      const quantity = bidItem?.quantity || 1;
      const warrantyMonths = bidItem?.qualityMetrics?.warrantyMonths || 12;
      
      const initialPurchase = unitPrice * quantity;
      const maintenanceCost = initialPurchase * 0.15; // 15% annual maintenance
      const trainingCost = initialPurchase * 0.05; // 5% training
      const consumablesCost = initialPurchase * 0.10; // 10% consumables
      
      const totalTCO = initialPurchase + maintenanceCost + trainingCost + consumablesCost;
      
      return {
        initialPurchase,
        maintenanceCost,
        consumablesCost,
        trainingCost,
        sterilizationCost: 0,
        totalTCO,
        costPerProcedure: totalTCO / ((hospitalUsageData?.annualProcedures || 500) * 5),
        comparisonWithMarket: totalTCO < 100000 ? 'BELOW_AVERAGE' : totalTCO < 500000 ? 'AVERAGE' : 'ABOVE_AVERAGE'
      };
    } catch (error) {
      console.error('TCO calculation error:', error);
      return { initialPurchase: 0, maintenanceCost: 0, totalTCO: 0, costPerProcedure: 0, comparisonWithMarket: 'AVERAGE' };
    }
  }
}

// Export as singleton
const aiServices = new AIService();

export default aiServices;
