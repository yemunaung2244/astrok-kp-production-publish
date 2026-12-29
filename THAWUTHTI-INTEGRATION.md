# AstroK Pro / Thawuthti Sann integration
Base AstroK commit: 776153677075515297a11c775adb3810269adce9
Imported Thawuthti source: 58eda7325b169274fd6e988d72b0fafaa4573191
Apply only after comparing Mac source and current GitHub main and backing up all local work.
Use `git apply --check` first; do not force through a conflict.
Owner confirmed 29 Dec 2026: birth chart calculation free to all; readings, saved charts/backup and other modes available with active M-Sann Premium or Bank Vault (existing all-system Premium also qualifies under existing entitlement rules); PDF export/print/share only active Bank Vault. No new price, key, payment, wallet transaction or change to the separate standalone app. The offline application enforces these tiers through the current wallet in its parent frame, with a free-only fallback when opened directly. This is an offline UI entitlement, not server-side DRM.
The calculator retains its own chart save/load/backup import/export; no existing data is automatically copied or merged. Storage is astrok.web.thawuthti.saved.v1. Existing standalone backup can be deliberately imported using its own chart backup UI.
The parent offline service worker manages the bundled assets. Native Android PDF sharing uses the pre-existing sharePdfBase64 bridge; browser download remains unchanged. No native APK changes.
Verification: targeted tests 12/12 (calculation, tier cases, direct access and action guards, KP and Android update); full tests 87 pass, 8 pre-existing failures (same baseline failures). Browser/device UI, actual PDF download, Android share and fresh offline launch still need testing on Mac before production deployment.
