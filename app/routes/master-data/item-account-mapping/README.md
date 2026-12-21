# Item Class Account Mapping

Copy the `item-account-mapping` directory into `/app/routes/`.

Expected routes:
- `/master-data/item-account-mapping`
- `/master-data/item-account-mapping/new`
- `/master-data/item-account-mapping/:id`

The implementation follows the uploaded `vendors.zip` module pattern and uses `db.orm.public`.

Note: if your project uses a manually maintained React Router route config, register these route files using the same convention as the existing `vendors` routes. The database model in the supplied schema has no `isActive` field on the mapping itself; active checks are applied to Item Class and Chart of Account choices.
