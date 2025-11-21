/**
 * CREDENCIALES INTEGRADAS - ECOSISTEMA TRASCENDENTAL
 * Todas las plataformas sincronizadas en tiempo real
 */

export const credentials = {
  // ===== OPENAI (Generación de Contenido IA) =====
  openai: {
    organization: "org-HNHXf8YMYPcVgQGyITvWArvG",
    apiKeys: [
      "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",
      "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",
      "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",
      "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",
    ],
  },

  // ===== GOOGLE SHEETS (Sincronización de Datos) =====
  googleSheets: {
    sheetId: "1bNqqtvLgE7WbW_smSYqsmE7pUQod7zIovVThcHBKM74",
    clientIds: [
      "1053365797432-1bnld6e54g8djlkpu30j0e6lnmc2mp64.apps.googleusercontent.com",
      "1053365797432-rn5i64vil8lf35qu194ugh10rr993vqa.apps.googleusercontent.com",
      "1053365797432-1m84a584g5p6m4jnfrrk94cgmk02atrv.apps.googleusercontent.com",
    ],
    clientSecrets: [
      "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",
      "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",
    ],
    apiKeys: [
      "AIzaSyAE49-V5mAB1IUV2PD6paP1j4Pbu1BzWwA",
      "AIzaSyDIarfcOJ1SOcn_Mq_wHYtIHLGIlLem4xk",
    ],
  },

  // ===== N8N (Automatización y Webhooks) =====
  n8n: {
    apiTokens: [
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmNjYyNzU3Yy1hMzFmLTQ2ZDYtYWFhMy1mNjNmYWM2ZDBhNzQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzYzNjcxMTYyfQ.kx5oTvNmSavbQGAlpBDeSjTFp_omy1bDev2CXumY4XY",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0ZDEwODYxYy03MjNlLTQ2ZGEtYmI1Yi0zNWY2ZmJkNjA4YWUiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzMDU4NjQxfQ.Dc2c8SqXIPemwziVklaxMmIfHpDfmJn8PHn973hoZfg",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiNGNjZWY4Mi1jMDQ3LTQ3NjUtYjJjNS1lMzk4ODc0NmFiM2YiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUyMzQxMzk0LCJleHAiOjE3NTQ4ODQ4MDB9.BfkKdOA6gIV8Zl2hD6ZIsbU8-9yxV1OrkICB8f5xNZo",
    ],
    webhookUrl: "http://localhost:5678/webhook-test/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmNjYyNzU3Yy1hMzFmLTQ2ZDYtYWFhMy1mNjNmYWM2ZDBhNzQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzYzNjcxMTYyfQ.kx5oTvNmSavbQGAlpBDeSjTFp_omy1bDev2CXumY4XY",
  },

  // ===== AMAZON AFFILIATE (60+ Tracking IDs) =====
  amazon: {
    paApiKey: "3d629d2c-33e2-4510-87c5-6e2a5906f3aa",
    rapidApiKey: "45675da25bmshe5061d3f91f9da5p158ffajsn78b3f2e0c153",
    trackingIds: {
      us: { primary: "diegoedgard02-20", secondary: "luz050-20" },
      ca: { primary: "diegoedgard0c-20" },
      uk: {
        primary: "diegoedgard20-21",
        youtube: "luz418-21",
        blog: "luz418008-21",
        email: "luz418102-21",
        social: "luz418209-21",
      },
      es: {
        primary: "diegoedgard08-21",
        youtube: "luz41800d-21",
        blog: "luz4180c-21",
        email: "luz418103-21",
        social: "luz418201-21",
      },
      de: {
        primary: "diegoedgar016-21",
        youtube: "luz4180-21",
        blog: "luz41803-21",
        email: "luz418108-21",
        social: "luz41820b-21",
      },
      fr: {
        primary: "diegoedgard06-21",
        youtube: "luz418003-21",
        blog: "luz4180b-21",
        email: "luz41810f-21",
        social: "luz4182-21",
      },
      it: {
        primary: "diegoedgard04-21",
        youtube: "luz418004-21",
        blog: "luz41806-21",
        social: "luZ418207-21",
      },
      au: { primary: "luz41-22" },
      sg: { primary: "luz4183-22" },
      pl: { primary: "diegoedgardo-21" },
      se: { primary: "diegoedgard01-21" },
      nl: { primary: "diegoedgard03-21" },
      be: { primary: "diegoedgard05-21" },
    },
  },

  // ===== TWITTER/X (Publicación Automática) =====
  twitter: {
    bearerToken: "AAAAAAAAAAAAAAAAAAAAALW20wEAAAAAdE4qIOgr3A4ifY45%2BWvO3WFBfdc%3Dl9lyQwU2urKUMrAbSouaV94Njd3y8HU1KQA6bzDCv4EuRxyaFO",
    apiKey: "GM3gc02cRkfK7a8O8lr2YqQyO",
    apiKeySecret: "LFh2NwnYWjHzVU8lpLD2KHZEZqh6AuAiN0UwUEQnuRPCfJsbdf",
    accessToken: "1226693023179923457-VzyjRknj9llQEnUTgaoItMknYyiRzL",
    accessTokenSecret: "FMPhZcuNSCjhyATaWxQEBOdeyVmrq4Bcyt3Ijlav40u9J",
    profileUrl: "https://x.com/Diegoco34921833",
  },

  // ===== TELEGRAM (Alertas en Tiempo Real) =====
  telegram: {
    botToken: "8267747020:AAEHJ20w97okxTDP0-V00u5S8iKGThL-Vbk",
    chatId: "@d3h1ckt4rglobal_bot",
  },

  // ===== HOTMART (Sincronización de Ventas) =====
  hotmart: {
    clientIds: [
      "7c27878d-e99c-422a-9377-849545414e16",
      "9465090b-11d1-46fb-8ef9-f02a9a23897b",
    ],
    clientSecrets: [
      "1f7fe089-190f-4d11-b007-2ca2c0ef48e6",
      "5e9c3f52-df62-460d-a709-601d053a354e",
    ],
    affiliateLinks: {
      ansiedad: "https://go.hotmart.com/A99686401D",
      vidaSinAnsiedad: "https://go.hotmart.com/B99686440A",
      bisuteria: "https://go.hotmart.com/Y99686464D",
      escapaDelSistema: "https://go.hotmart.com/D99686603P",
      dineroEnOrden: "https://go.hotmart.com/P99686617U",
      licuadoCalorico: "https://go.hotmart.com/G99686654H",
      inversionesSeguras: "https://go.hotmart.com/J99686661V",
      educacionDigital: "https://go.hotmart.com/X99686672O",
      herramientasDigitales: "https://go.hotmart.com/J99686682D",
      conquistaTuDestino: "https://go.hotmart.com/X99686703R",
      pianonautas: "https://go.hotmart.com/O99686712H",
      mentoringIndep: "https://go.hotmart.com/Y99686722F",
      influencerVirtual: "https://go.hotmart.com/Q99686758C",
      sublimacion: "https://go.hotmart.com/S99686768G",
      ecommerceAccelerator: "https://go.hotmart.com/H99686793Q",
      afiliadorXpress: "https://go.hotmart.com/L99686817P",
    },
  },

  // ===== AIRTABLE (Base de Datos Centralizada) =====
  airtable: {
    tokens: [
      "2b7caa64598261f8118cd4ea106a3918d92671b6",
      "patc7KbqmgqpRNZTF.a9ea5045a90c903994222995ef82edbe6a26f5f152cbf41429de79a04ecd3c64",
    ],
    baseIds: [
      "appvNPlRSNSsZuQZm",
      "apptvK3QDJyOZwV5Y",
    ],
  },

  // ===== SHOPIFY (E-commerce) =====
  shopify: {
    apiKey: "ee60ce3bb15af414d2bba64427726d51",
    apiSecret: "65d3b0e61a8264194495b8ff78429ab5",
    adminAccessToken: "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",
  },

  // ===== IA AVANZADA =====
  ai: {
    stability: {
      apiKey: "sk-jgcYSFy5dx4XCBB28LaK9oHkaWqh8n9ba6x8fsaoFQM55AMB",
    },
    deepseek: {
      apiKey: "APS-dTFEmbSVe7JKbKvsQmUhV9m1x8SiLwYB",
    },
    grok: {
      apiKeys: [
        "APS-LxCcVrShKkApuHFQ4a245cxgkiKpfNqb",
        "APS-Re9AX1k81Nl71YKzvZbdizylin4fNcdQ",
      ],
    },
  },

  // ===== WEB SCRAPING =====
  scraping: {
    rainforest: {
      apiKey: "908371FF585A4000A6A482EDBD0BD7BF",
    },
    apify: {
      userId: "rZpnZeMlSXhfxIagW",
      apiToken: "apify_api_ZaKJxjLM8CJTyDwnyltYK8l6dQSjdd3xMEve",
    },
  },

  // ===== FACEBOOK =====
  facebook: {
    apiKey: "576881582383647",
    profileUrl: "https://www.facebook.com/profile.php?id=61573659429737",
  },
};

export default credentials;
