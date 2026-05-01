INSERT INTO yinAITechYangProducts (
  uid, baseId, title, category, description, ecosystem, level,
  price, language, avatarColor, version, integrityHash, watchdog,
  createdAt, updatedAt
) VALUES
('PROD_002', 'PROD_002', 'Maestría en Prompt Engineering', 'Cyber-Security', 'Maestría en Prompt Engineering', 'YinAITechYang', 'starter', 6.99, 'ES', '#3b82f6', '2.0', 'f673cfb88cf182e6b4f10fc705bb386d33d3a0cca209631bc7830c6cd4ecfd08', 1, NOW(), NOW()),
('PROD_001', 'PROD_001', 'Protocolo Nexus: IA Avanzada', 'Quantum AI', 'Protocolo Nexus: IA Avanzada', 'YinAITechYang', 'ready', 6.99, 'EN', '#ef4444', '2.0', '8e2e142ad6af0a30bbe3fb73ada687481140e1749e6ea4a25e1d86b97c9e736d', 1, NOW(), NOW()),
('PROD_003', 'PROD_003', 'SaaS Automation Framework', 'SaaS Scale', 'SaaS Automation Framework', 'YinAITechYang', 'superpremium', 6.99, 'DE', '#10b981', '2.0', '52526880fd2d4c61ba8a6c3190291eb7965966fe8aefe2a4dd14b57841c0c0ed', 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  price = VALUES(price),
  updatedAt = NOW();