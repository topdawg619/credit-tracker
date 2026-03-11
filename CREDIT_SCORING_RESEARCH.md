# Credit Scoring Research Summary

> Research compiled for the Credit Tracker React.js simulator UI.  
> Data source: Official FICO, VantageScore, and bureau documentation.  
> Last updated: March 10, 2026

---

## Table of Contents

1. [Overview: How Credit Scores Work](#overview)
2. [FICO Score 8](#fico-score-8)
3. [FICO Score 9](#fico-score-9)
4. [VantageScore 3.0](#vantagescore-30)
5. [VantageScore 4.0](#vantagescore-40)
6. [Equifax](#equifax)
7. [Experian](#experian)
8. [TransUnion](#transunion)
9. [Model Comparison Chart](#comparison)
10. [Universal Tips & Common Myths](#universal-tips)

---

## Overview: How Credit Scores Work {#overview}

Credit scores are three-digit numbers (generally 300–850) calculated from data in your credit reports. They predict the likelihood that you'll repay a debt as agreed. Multiple scoring models exist — FICO and VantageScore are the two dominant frameworks — and each of the three major bureaus (Equifax, Experian, TransUnion) may hold slightly different data, resulting in varying scores.

**Key concepts:**
- **Hard inquiry**: When a lender pulls your credit for a loan/card application — temporarily lowers score
- **Soft inquiry**: When you check your own credit or a lender checks for pre-approval — no impact
- **Credit utilization**: Your credit card balance ÷ your credit limit (lower is better)
- **Derogatory marks**: Late payments, collections, bankruptcies, foreclosures — all damaging
- **Tradeline**: Any credit account on your report (card, loan, mortgage, etc.)

---

## FICO Score 8 {#fico-score-8}

**Range:** 300 – 850  
**Status:** Most widely used — 90%+ of U.S. lending decisions use FICO Score 8

### Score Tiers
| Tier | Range | Status |
|------|-------|--------|
| Exceptional | 800–850 | Best rates guaranteed |
| Very Good | 740–799 | Above-average offers |
| Good | 670–739 | Standard approvals |
| Fair | 580–669 | Higher rates, limited options |
| Poor | 300–579 | Secured products only |

### Scoring Factors
| Factor | Weight | Notes |
|--------|--------|-------|
| Payment History | 35% | Single most important factor |
| Credit Utilization | 30% | Keep under 10% for best scores |
| Length of Credit History | 15% | Average age + oldest account |
| Credit Mix | 10% | Installment + revolving combo |
| New Credit | 10% | Hard inquiries + new accounts |

### Key Features
- Ignores paid-off collection accounts (improvement over earlier FICO versions)
- Counts authorized user accounts (helpful for credit building)
- More sensitive to high credit card utilization than older versions
- Treats isolated late payments on otherwise clean files more leniently

### Common Lenders
Bank of America, Chase, Wells Fargo, Citi, Capital One, Discover, AmEx, most major credit unions, all mortgage lenders

### Top Improvement Tips
1. **Pay every bill on time, every month** — 35% of your score depends on it
2. **Get utilization under 10%** — pay down card balances immediately
3. **Don't close old accounts** — preserves history length and available credit
4. **Limit new applications** — each hard pull costs 5–10 points
5. **Become an authorized user** on a trusted person's old, low-utilization card
6. **Use Experian Boost** to add utility/streaming payments (adds 0–15 points)
7. **Dispute any errors** at AnnualCreditReport.com

---

## FICO Score 9 {#fico-score-9}

**Range:** 300 – 850  
**Status:** Newer version, not yet fully adopted — GSE transition still in progress

### Score Tiers
Same tiers as FICO Score 8 (300–580 Poor through 800–850 Exceptional)

### Scoring Factors
| Factor | Weight | Notes |
|--------|--------|-------|
| Payment History | 35% | Medical collections weighted less |
| Credit Utilization | 30% | Rental history can be incorporated |
| Length of Credit History | 15% | Same as FICO 8 |
| Credit Mix | 10% | Rental tradelines can factor in |
| New Credit | 10% | Same rate-shopping protections |

### Key Differences from FICO 8
- **Medical collections** are weighted significantly less than other collection types
- **Paid collections** (including medical) are **completely ignored**
- **Rental payment history** can be incorporated if landlord reports it
- More consumer-friendly for those with medical debt situations
- Not yet adopted by Fannie Mae/Freddie Mac for mortgage underwriting (as of 2026)

### Common Lenders
Some forward-thinking credit unions, select online lenders, Navy Federal (select products), Pentagon Federal (select products)

### Top Improvement Tips
1. **Pay off outstanding medical collections** — paid medical debt is completely ignored by FICO 9
2. **Ask your landlord to report rental payments** to TransUnion, Equifax, or Experian
3. **Negotiate pay-for-delete** on non-medical collections
4. **Maintain perfect payment history** — still 35% of the score
5. **Keep utilization under 10%** — same sensitivity as FICO 8
6. **Use rental reporting services** like Rental Kharma or RentTrack

---

## VantageScore 3.0 {#vantagescore-30}

**Range:** 300 – 850  
**Status:** Widely used for free credit monitoring (Credit Karma, Capital One CreditWise)

### Score Tiers
| Tier | Range | Notes |
|------|-------|-------|
| Excellent | 781–850 | VantageScore's top tier starts at 781, not 800 |
| Good | 661–780 | |
| Fair | 601–660 | |
| Poor | 500–600 | |
| Very Poor | 300–499 | |

### Scoring Factors
| Factor | Weight | Notes |
|--------|--------|-------|
| Payment History | 40% | Highest weight — more than FICO |
| Age and Type of Credit | 21% | Combines FICO's "Length" + "Mix" |
| Credit Utilization | 20% | |
| Balances | 11% | Raw dollar amounts, not just ratios |
| Recent Credit | 5% | Inquiries + new accounts |
| Available Credit | 3% | Total available revolving credit |

### Key Differences from Standard FICO
- Created **jointly by all three bureaus** (Equifax, Experian, TransUnion)
- Can score consumers with **as little as 1 month** of credit history (FICO requires 6 months)
- Combines credit age and credit mix into **one combined factor**
- **Paid medical collections are excluded** from scoring
- Traffic tickets and non-loan fines do not appear
- Score tiers are different — "Excellent" starts at **781**, not 800
- Most commonly seen in **free monitoring tools**

### Common Lenders/Users
Credit Karma (monitoring), Capital One CreditWise, Chase Credit Journey, some auto lenders, LendingClub, some credit unions

### Top Improvement Tips
1. **Payment history is 40%** — higher than FICO, every on-time payment matters more
2. **If credit-new, open one account** — VantageScore scores you after just 1 month
3. **Build both revolving + installment credit** — combined Age+Type factor is 21%
4. **Request credit limit increases** without hard pull — improves Available Credit and utilization
5. **Pay down total debt**, not just card balances — Balances factor at 11%
6. **Pay off medical collections** — VS 3.0 ignores them once paid

---

## VantageScore 4.0 {#vantagescore-40}

**Range:** 300 – 850  
**Status:** Next-generation model; being considered by Fannie Mae/Freddie Mac

### Score Tiers
Same tiers as VantageScore 3.0 (Excellent starts at 781)

### Scoring Factors
| Factor | Weight | Notes |
|--------|--------|-------|
| Payment History | 41% | Uses trended data (not just snapshot) |
| Depth of Credit | 20% | Renamed; incorporates 24-month trends |
| Credit Utilization | 20% | Trended utilization — average over 24 months |
| Recent Credit | 11% | BNPL data integration underway |
| Balances | 6% | Reduced from 11% in VS 3.0 |
| Available Credit | 2% | Reduced from 3% in VS 3.0 |

### Key Differences from Standard FICO
- **Trended data**: Evaluates credit behavior over **24 months**, not just a point-in-time snapshot
- Distinguishes between consumers who **pay in full** vs. those who **carry balances**
- **Medical collections completely removed** from scoring (per CFPB guidance, effective 2025)
- **BNPL (Buy Now Pay Later)** data integration in progress
- **Utility and telecom data** can be incorporated through trended datasets
- Being evaluated by **Fannie Mae and Freddie Mac** for GSE mortgage lending
- More predictive of future default risk due to behavioral trend analysis

### Common Lenders/Users
TransUnion products, some progressive credit unions, Fannie/Freddie transition lenders, some online lenders

### Top Improvement Tips
1. **Pay in full, not minimum** — VS 4.0 sees your payment behavior trends, not just amounts
2. **Show consistent downward utilization trend** — trended data rewards improvers
3. **Medical collections no longer matter** — focus on non-medical debt instead
4. **Keep accounts long-term** — Depth of Credit rewards sustained, stable history
5. **Avoid clustering new applications** — Recent Credit at 11%, behavioral patterns matter
6. **Use Experian Boost or similar** — utility/telecom trended data can now help

---

## Equifax {#equifax}

**Score Range:** 280 – 850 (unique minimum of 280)  
**Primary FICO Version for Mortgages:** FICO Score 5 (Equifax Beacon)

### Score Tiers
| Tier | Range |
|------|-------|
| Exceptional | 800–850 |
| Very Good | 740–799 |
| Good | 670–739 |
| Fair | 580–669 |
| Poor | 280–579 |

### Scoring Factors (FICO-aligned)
| Factor | Weight |
|--------|--------|
| Payment History | 35% |
| Amounts Owed | 30% |
| Length of Credit History | 15% |
| Credit Mix | 10% |
| New Credit | 10% |

### Key Differentiators
- Unique minimum score floor of **280** (vs. 300 for others)
- **Major 2017 data breach** — 147 million consumers exposed; proactive freeze recommended
- Uses **Equifax Beacon Score** (proprietary) alongside FICO/VantageScore
- **FICO Score 5** (based on Equifax data) is the standard for mortgage underwriting
- Equifax's workforce solutions division holds extensive employment verification data
- Commonly pulled alongside TransUnion for mortgage applications

### Common Lenders
All mortgage lenders (tri-merge pull), Bank of America, Wells Fargo, Citibank, USAA, Navy Federal CU, department store cards

### Top Improvement Tips
1. **Place a free credit freeze** at Equifax.com — especially important post-2017 breach
2. **Check your Equifax report separately** — data differs by bureau; errors are bureau-specific
3. **Keep utilization under 30%** (ideally 10%) — Amounts Owed is 30%
4. **Monitor via Equifax Core Credit** (free) for alerts and score tracking
5. **Dispute Equifax-specific errors** directly at Equifax.com (bureaus have 30 days to investigate)

---

## Experian {#experian}

**Score Range:** 300 – 850  
**Primary FICO Version for Mortgages:** FICO Score 2 (Experian/Fair Isaac Risk Model)

### Score Tiers
Standard FICO tiers: Poor (300–579) through Exceptional (800–850)

### Scoring Factors (FICO-aligned)
| Factor | Weight |
|--------|--------|
| Payment History | 35% |
| Credit Utilization | 30% |
| Length of Credit History | 15% |
| Credit Mix | 10% |
| New Credit | 10% |

### Key Differentiators
- **Experian Boost**: Unique free tool to add utility, phone, and streaming payments to your Experian file
- Only bureau offering a **free FICO Score 8** (not just VantageScore) directly to consumers
- Most commonly pulled by **credit card issuers**
- Experian Boost can add **10–15 points** for thin-file or rebuilding consumers
- Keeps closed positive accounts on file for **up to 10 years**
- **FICO Score 2** (Experian data) is the mortgage standard for this bureau
- Most robust fraud detection tools among the three bureaus

### Common Lenders
American Express (primary), Barclays (primary), Chase, Discover, Capital One, most credit card issuers, some auto lenders

### Top Improvement Tips
1. **Use Experian Boost immediately** — free, no downside, adds utility/streaming to your file
2. **Check Experian-specific accounts** — some creditors only report to Experian
3. **Pay before statement closing date** — lowers the reported balance = lower utilization
4. **Get your free FICO Score 8** directly at Experian.com — rare for bureaus to offer
5. **Freeze your Experian report** when not applying — free, instant to unfreeze

---

## TransUnion {#transunion}

**Score Range:** 300 – 850  
**Primary FICO Version for Mortgages:** FICO Score 4 (TransUnion EMPIRICA)

### Score Tiers
Standard FICO tiers: Poor (300–579) through Exceptional (800–850)

### Scoring Factors (FICO-aligned)
| Factor | Weight |
|--------|--------|
| Payment History | 35% |
| Amounts Owed | 30% |
| Length of Credit History | 15% |
| Credit Mix | 10% |
| New Credit | 10% |

### Key Differentiators
- **TransUnion CreditVision** adds **30 months of trended behavioral data**
- Most frequently pulled by **auto lenders**
- Most detailed **employment history tracking** among the three bureaus
- **Credit Karma** provides free TransUnion VantageScore 3.0 access
- **FICO Score 4** (TransUnion data) is the mortgage underwriting standard for this bureau
- TransUnion **SmartMove** is the leading tenant screening product
- Rental payment history can be incorporated via CreditVision
- May hold data from creditors that don't report to Equifax or Experian

### Common Lenders
Auto dealers and finance companies (frequently preferred), Credit Karma (monitoring), Pentagon Federal CU, USAA, TD Bank, Synchrony Bank, regional credit unions, apartment applications

### Top Improvement Tips
1. **Focus TransUnion score if buying a car** — auto lenders pull TransUnion most often
2. **Monitor free via Credit Karma** — TransUnion VantageScore with real-time alerts
3. **Show improving utilization trends** — CreditVision analyzes 30-month behavioral history
4. **Check TransUnion for unique accounts** — some lenders only report here
5. **Use rental reporting services** (RentTrack, PayYourRent) — TransUnion accepts rental tradelines

---

## Model Comparison Chart {#comparison}

| Model | Score Range | "Good" Starts | "Excellent" Starts | Widely Used By | Unique Feature |
|-------|-------------|---------------|-------------------|----------------|----------------|
| FICO 8 | 300–850 | 670 | 800 | ~90% of U.S. lenders | The industry standard |
| FICO 9 | 300–850 | 670 | 800 | Some credit unions, online lenders | Ignores paid collections |
| VantageScore 3.0 | 300–850 | 661 | 781 | Credit Karma, monitoring tools | 1-month to first score |
| VantageScore 4.0 | 300–850 | 661 | 781 | Fannie/Freddie (transitioning) | 24-month trended data |
| Equifax | 280–850 | 670 | 800 | Mortgage lenders (tri-merge) | FICO 5 for mortgages |
| Experian | 300–850 | 670 | 800 | Credit card issuers | Experian Boost available |
| TransUnion | 300–850 | 670 | 800 | Auto lenders | CreditVision trended data |

### Factor Weight Comparison

| Factor | FICO 8 | FICO 9 | VS 3.0 | VS 4.0 |
|--------|--------|--------|--------|--------|
| Payment History | 35% | 35% | 40% | 41% |
| Utilization/Amounts Owed | 30% | 30% | 20% | 20% |
| Credit History Length | 15% | 15% | — | — |
| Credit Mix | 10% | 10% | — | — |
| Age + Type of Credit | — | — | 21% | 20% |
| New Credit | 10% | 10% | 5% | 11% |
| Balances | — | — | 11% | 6% |
| Available Credit | — | — | 3% | 2% |

---

## Universal Tips & Common Myths {#universal-tips}

### Universal Tips
1. Check all three bureau reports for free at **AnnualCreditReport.com** annually
2. Set up **autopay** for at least the minimum on all accounts
3. **Dispute errors in writing** and keep records — bureaus have 30 days to respond
4. **Credit freezes** at all three bureaus are free and instant — use them between applications
5. A mix of credit types is better than many accounts of one type
6. Time heals most credit wounds — bankruptcy impact diminishes significantly after 3–4 years
7. **Never pay a credit repair company** to do things you can do yourself for free

### Common Myths Debunked

| Myth | Fact |
|------|------|
| Checking your own credit hurts your score | Checking your own credit is a soft inquiry — zero impact |
| Carrying a small balance helps your score | Paying in full every month is always better |
| Closing old cards improves your score | Closing cards reduces history and available credit — both hurt |
| All scoring models are the same | FICO and VantageScore differ significantly; scores vary 20–50 points |
| You only have one credit score | You have dozens — different models × 3 bureaus = many scores |
| Income affects your credit score | Income is never included in credit score calculations |

### Score Impact Timeline

**Immediate (1–2 billing cycles):**
- Paying down credit card balances
- Adding Experian Boost for utility/streaming
- Removing a dispute/error from your report

**Short-term (1–6 months):**
- Becoming an authorized user on a positive account
- Opening a secured credit card and using it responsibly
- Settling a collection with pay-for-delete negotiation

**Long-term (1–7+ years):**
- Building 7+ year history of perfect payments
- Recovering from bankruptcy (major improvement after 2–3 years)
- Growing average account age through sustained account longevity

---

*Data compiled for credit-tracker React.js simulator. All information is based on publicly available documentation from FICO, VantageScore Solutions, and the three major credit bureaus.*
