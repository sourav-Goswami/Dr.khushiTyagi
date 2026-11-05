-- =====================================================================
-- Feedback round (Oct 2026)
--   1. Every offering and every investment earns a 20% guaranteed return.
--      Existing credits are recomputed at 20% with the same rule the
--      nightly job uses, completed terms are topped up to the exact
--      promise and their maturities (balance) follow.
--   2. Onboarding: "Others" for past investments (with the investor's own
--      words) and finer budget brackets.
--   3. The public site's contact details, hero, footer, story and FAQ move
--      into an admin-editable document.
-- =====================================================================

-- ---------- 1. 20% guaranteed, for everyone ----------
UPDATE properties SET promised_return = 20.00;
UPDATE properties SET description = REPLACE(description, 'promised annual return', 'guaranteed annual return');
UPDATE holdings SET promised_return = 20.00;

-- Each day: cost basis × 20 ÷ 36500, truncated to paise (as EarningsLedger credits it).
UPDATE earnings SET annual_rate = 20.00, amount = TRUNC(principal * 20.00 / 36500, 2);

-- A completed term's maturity day tops the term up to the exact unrounded sum of its days.
UPDATE earnings e
SET amount = e.amount + t.top_up
FROM (SELECT m.investor_id, m.property_id, m.matured_on,
             ROUND(SUM(x.principal * x.annual_rate) / 36500, 2) - SUM(x.amount) AS top_up
      FROM maturities m
      JOIN earnings x ON x.investor_id = m.investor_id AND x.property_id = m.property_id
                     AND x.accrual_date > m.started_on AND x.accrual_date <= m.matured_on
      GROUP BY m.id, m.investor_id, m.property_id, m.matured_on) t
WHERE e.investor_id = t.investor_id AND e.property_id = t.property_id AND e.accrual_date = t.matured_on;

-- What each completed term paid into the balance.
UPDATE maturities m
SET returns = COALESCE((SELECT SUM(x.amount) FROM earnings x
                        WHERE x.investor_id = m.investor_id AND x.property_id = m.property_id
                          AND x.accrual_date > m.started_on AND x.accrual_date <= m.matured_on), 0);

UPDATE earning_runs r
SET total = COALESCE((SELECT SUM(e.amount) FROM earnings e WHERE e.accrual_date = r.accrual_date), 0);

-- ---------- 2. Onboarding answers ----------
ALTER TABLE investor_profiles ADD COLUMN previous_investments_other VARCHAR(120);

-- The ₹25 L brackets don't map onto ₹10 L steps; those investors are asked again (only "Above ₹50 L" carries over).
ALTER TABLE investor_profiles DROP CONSTRAINT investor_profiles_investment_budget_check;
UPDATE investor_profiles SET investment_budget = NULL WHERE investment_budget IN ('BELOW_25L', 'FROM_25L_TO_50L');
ALTER TABLE investor_profiles ADD CONSTRAINT investor_profiles_investment_budget_check
    CHECK (investment_budget IN ('BELOW_10L', 'FROM_10L_TO_20L', 'FROM_20L_TO_30L', 'FROM_30L_TO_40L',
                                 'FROM_40L_TO_50L', 'ABOVE_50L'));

-- ---------- 3. Admin-editable site content ----------
CREATE TABLE site_settings (
    id          SMALLINT PRIMARY KEY CHECK (id = 1),
    content     JSONB       NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL,
    updated_by  UUID REFERENCES users (id)
);

INSERT INTO site_settings (id, content, updated_at) VALUES (1, $site$
{
  "company": {
    "name": "Mitti Money Private Limited",
    "email": "info@mittimoney.com",
    "phone": "+91 92184 67500",
    "whatsapp": "919218467500",
    "address": {
      "en": "91Springboard, Bhutani 62 Avenue, Block C, Sector 62, Noida, Uttar Pradesh 201309",
      "hi": "91स्प्रिंगबोर्ड, भूटानी 62 एवेन्यू, ब्लॉक C, सेक्टर 62, नोएडा, उत्तर प्रदेश 201309"
    },
    "mapUrl": "https://maps.google.com/?q=91springboard+Bhutani+62+Avenue+Sector+62+Noida"
  },
  "hero": {
    "badgeLabel": {
      "en": "Mitti Money",
      "hi": "मिट्टी मनी"
    },
    "badge": {
      "en": "Delhi NCR’s ONLY Proptech company",
      "hi": "दिल्ली NCR की इकलौती प्रॉपटेक कंपनी"
    },
    "taglineLead": {
      "en": "Premium Land.",
      "hi": "प्रीमियम ज़मीन।"
    },
    "taglineAccent": {
      "en": "Every Hand.",
      "hi": "हर हाथ में।"
    },
    "subtitle": {
      "en": "Co-own institutional-grade Delhi NCR real estate — Lutyens bungalows, Golf Course Road penthouses, Grade-A offices — from **₹5 lakh**. A 20% guaranteed annual return, credited to your account every day. Every asset in its own audited SPV.",
      "hi": "दिल्ली NCR की बेहतरीन प्रॉपर्टी — लुटियंस के बंगले, गोल्फ़ कोर्स रोड के पेंटहाउस, ग्रेड-A ऑफ़िस — में हिस्सेदारी, सिर्फ़ **₹5 लाख** से। 20% गारंटीड सालाना रिटर्न, हर दिन आपके खाते में जमा। हर प्रॉपर्टी अपने अलग, ऑडिटेड SPV में।"
    },
    "imageUrl": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=2400&q=80&auto=format&fit=crop"
  },
  "footerTagline": {
    "en": "Premium Land. Every Hand. Co-ownership of Delhi NCR’s most coveted addresses — held in audited SPVs, with a 20% guaranteed return credited every single day.",
    "hi": "प्रीमियम ज़मीन। हर हाथ में। दिल्ली NCR के सबसे प्रतिष्ठित पतों में साझेदारी — ऑडिटेड SPV में सुरक्षित, और 20% गारंटीड रिटर्न हर दिन आपके खाते में।"
  },
  "social": {
    "instagram": "",
    "linkedin": "",
    "youtube": "",
    "x": "",
    "facebook": ""
  },
  "story": [
    {
      "year": "2023",
      "title": {
        "en": "The desk opens",
        "hi": "डेस्क की शुरुआत"
      },
      "body": {
        "en": "Anaya and Karan leave their funds and register Mitti Money in Gurugram with one conviction: the best addresses should not need a family office.",
        "hi": "अनाया और करण ने अपने फ़ंड छोड़कर गुरुग्राम में Mitti Money रजिस्टर किया, इस यक़ीन के साथ कि बेहतरीन पतों के लिए फ़ैमिली ऑफ़िस ज़रूरी नहीं होना चाहिए।"
      }
    },
    {
      "year": "2024",
      "title": {
        "en": "First SPV closes",
        "hi": "पहला SPV पूरा"
      },
      "body": {
        "en": "The Crest Residence 22F is fractionalised across 38 co-owners in 19 days.",
        "hi": "द क्रेस्ट रेज़िडेंस 22F सिर्फ़ 19 दिनों में 38 सह-मालिकों में बँट गया।"
      }
    },
    {
      "year": "2025",
      "title": {
        "en": "₹200 Cr on the book",
        "hi": "₹200 करोड़ की संपत्ति"
      },
      "body": {
        "en": "Twelve properties live; KPMG appointed as independent auditor of every SPV.",
        "hi": "बारह प्रॉपर्टी लाइव; हर SPV के स्वतंत्र ऑडिटर के रूप में KPMG नियुक्त।"
      }
    },
    {
      "year": "2026",
      "title": {
        "en": "The exchange goes live",
        "hi": "एक्सचेंज लाइव"
      },
      "body": {
        "en": "Co-owners can now trade units with each other — real estate with real liquidity.",
        "hi": "अब सह-मालिक आपस में यूनिट खरीद-बेच सकते हैं — रियल एस्टेट में असली लिक्विडिटी।"
      }
    }
  ],
  "faq": [
    {
      "q": {
        "en": "What exactly do I own?",
        "hi": "मैं असल में किसका मालिक बनता हूँ?"
      },
      "a": {
        "en": "Units in the special-purpose vehicle (SPV) that holds the property. Your ownership percentage is your units divided by the total units, and it entitles you to the same share of the sale proceeds. On top, you earn a 20% guaranteed annual return on what you invest.",
        "hi": "उस स्पेशल-पर्पज़ व्हीकल (SPV) के यूनिट का, जिसके पास प्रॉपर्टी है। आपकी हिस्सेदारी = आपके यूनिट ÷ कुल यूनिट, और उसी अनुपात में आपको बिक्री की राशि मिलती है। साथ ही, आपके निवेश पर 20% गारंटीड सालाना रिटर्न मिलता है।"
      }
    },
    {
      "q": {
        "en": "What is the minimum investment?",
        "hi": "न्यूनतम निवेश कितना है?"
      },
      "a": {
        "en": "Each offering sets a minimum number of units — typically ₹5–25 lakh. If fewer units than the minimum remain, you can take the last few.",
        "hi": "हर प्रॉपर्टी के लिए न्यूनतम यूनिट तय होते हैं — आमतौर पर ₹5–25 लाख। अगर न्यूनतम से कम यूनिट बचे हों, तो आप बचे हुए आख़िरी यूनिट ले सकते हैं।"
      }
    },
    {
      "q": {
        "en": "How and when do I get paid?",
        "hi": "मुझे पैसा कब और कैसे मिलता है?"
      },
      "a": {
        "en": "You earn a 20% guaranteed annual return on what you invest, and one day of it is credited to your account every night — you can watch it grow in the app. When the term (usually 12 months) ends, the amount you invested plus its returns move to your balance — withdraw it to your bank (our desk transfers it within one working day) or reinvest it in another property. Need it before the term ends? Request an early withdrawal of the whole investment, which our investment desk and an admin approve.",
        "hi": "आपके निवेश पर 20% गारंटीड सालाना रिटर्न मिलता है, और उसका एक दिन का हिस्सा हर रात आपके खाते में जमा होता है — ऐप में आप इसे बढ़ते देख सकते हैं। अवधि (आमतौर पर 12 महीने) पूरी होने पर आपकी निवेश की राशि और उसका रिटर्न आपके बैलेंस में आ जाता है — इसे अपने बैंक में निकालें (हमारी टीम एक कामकाजी दिन में ट्रांसफ़र कर देती है) या किसी दूसरी प्रॉपर्टी में दोबारा निवेश करें। अवधि से पहले चाहिए? पूरे निवेश की जल्दी निकासी का अनुरोध करें, जिसे हमारी टीम और एक एडमिन मंज़ूर करते हैं।"
      }
    },
    {
      "q": {
        "en": "Can I sell before the holding period ends?",
        "hi": "क्या मैं होल्डिंग अवधि खत्म होने से पहले बेच सकता हूँ?"
      },
      "a": {
        "en": "Yes. Once an offering is fully funded you can list units on the private exchange at a price within ±25% of the latest independent valuation. Our desk settles the transfer once the buyer’s funds arrive.",
        "hi": "हाँ। प्रॉपर्टी पूरी तरह फंडेड होने के बाद आप अपने यूनिट प्राइवेट एक्सचेंज पर ताज़ा स्वतंत्र मूल्यांकन के ±25% के दायरे में लिस्ट कर सकते हैं। ख़रीदार का पैसा आते ही हमारी टीम ट्रांसफ़र सेटल कर देती है।"
      }
    },
    {
      "q": {
        "en": "How do I pay for my units?",
        "hi": "यूनिट का भुगतान कैसे करूँ?"
      },
      "a": {
        "en": "By NEFT/RTGS to the SPV escrow account (you share the UTR and our desk confirms), or instantly online for tickets within the gateway limit.",
        "hi": "SPV के एस्क्रो खाते में NEFT/RTGS से (आप UTR नंबर बताते हैं और हमारी टीम पुष्टि करती है), या गेटवे सीमा के भीतर की राशि तुरंत ऑनलाइन।"
      }
    },
    {
      "q": {
        "en": "Can NRIs invest?",
        "hi": "क्या NRI निवेश कर सकते हैं?"
      },
      "a": {
        "en": "Yes, through NRO accounts subject to FEMA guidelines. Book a call and our desk will walk you through the documentation.",
        "hi": "हाँ, FEMA नियमों के तहत NRO खाते से। कॉल बुक करें, हमारी टीम आपको पूरी प्रक्रिया समझा देगी।"
      }
    }
  ]
}
$site$::jsonb, NOW());
