# Project Cleanup Plan

## Files to Archive/Remove

### Duplicate/Old Test Files (Keep test-unified.js only)
- ❌ test-attention.js (functionality in test-unified.js)
- ❌ test-confidence.js (functionality in test-unified.js)
- ❌ test-order.js (functionality in test-unified.js)
- ❌ test-order-number.js (standalone test, can be removed)
- ✅ test-unified.js (KEEP - main test script)

### Old Monolithic App File
- ❌ public/app.js (replaced by modular structure in public/js/)
- ✅ public/js/ (KEEP - new modular structure)

### Documentation Consolidation
Too many documentation files. Consolidate into:
- ✅ README.md (main entry point)
- ✅ FEATURES.md (feature list)
- ✅ API.md (API reference)
- ✅ DEPLOYMENT.md (deployment guide)
- ✅ TROUBLESHOOTING.md (troubleshooting)
- ✅ PRINTER-INTEGRATION.md (printer setup)
- ❌ ARCHITECTURE.md (merge into README or separate docs folder)
- ❌ CHANGELOG.md (can be in git history)
- ❌ CONFIDENCE-SCORE.md (merge into FEATURES.md)
- ❌ MODULAR-STRUCTURE.md (merge into README)
- ❌ PROJECT-SUMMARY.md (redundant with README)
- ❌ QUICK-REFERENCE.md (merge into README)
- ❌ TEST-README.md (merge into README)

## Cleanup Actions

1. Create `archive/` folder for old files
2. Move deprecated test scripts to archive
3. Move old app.js to archive
4. Consolidate documentation
5. Update README with all essential info
6. Clean up root directory
