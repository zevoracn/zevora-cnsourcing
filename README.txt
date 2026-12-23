ZEVORA ADMIN REBUILD PACKAGE

FILES TO REPLACE IN THE GITHUB REPOSITORY
1) admin/index.html  -> replace repository file admin/index.html
2) admin/admin.css   -> replace repository file admin/admin.css
3) admin/admin.js    -> replace repository file admin/admin.js

SUPABASE
The live Supabase project has already been updated with the document numbering migration.
The SQL migration is included at:
supabase/migrations/20261224_rebuild_document_numbering.sql
Do NOT run it again unless you intentionally need to reproduce the migration in another database.

The migration preserves existing records and uses:
- PI + CI: shared ZV-INV-YYYYMMDD-0001 sequence
- PL: ZV-PL-YYYYMMDD-0001
- QUO: ZV-QUO-YYYYMMDD-0001
- CT: ZV-CT-YYYYMMDD-0001

BACKEND MODULES
- Dashboard
- Customers
- Products (including product image uploads to the existing product-images bucket)
- Suppliers
- Documents (PI, CI, PL, QUO, CT; editable item rows; Excel and print-to-PDF export)

Orders, Inquiries, Supplier Products, Quotations and Quote Items are not shown in the new navigation. Their database tables are not deleted.

NOTES
- Keep the existing assets/css/site.css file; admin/index.html still loads it before admin/admin.css.
- The Supabase publishable key is retained from the current repository configuration.
- After replacing the three admin files, open /admin/ and test sign-in, customer/product/supplier CRUD, image upload, and each document type.
- PDF export uses the browser print dialog; choose “Save as PDF”.
