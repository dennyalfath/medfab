# Tracking plan: MedFab Back Office

This is the format to hand to developers for Lumina: one table of events, when they fire, and their properties.

## Design choices

- **Generic event names + a `menu` property.** `record_created` with `menu = products`, not `product_created`. Ten menus need about 20 events instead of 100+, and any chart can be broken down by `menu` or `menu_type`.
- **Identity:** `posthog.identify(email, {name, email, role})` on login and on session restore, `posthog.reset()` on logout.
- **Super properties** (sent with every event): `role`, `app_name = medfab-backoffice`, `app_version = v1`. Change `app_version` when you ship a redesign to compare before/after.
- **Person profiles:** `identified_only`, so anonymous visitors do not create profiles.
- Everything is defined in `lib/analytics.ts` (typed), so an event with a wrong property name fails the build.

## Common properties

| Property | Values |
|---|---|
| `menu` | products, materials, suppliers, customers, storage_locations, purchase_orders, goods_receipts, production_batches, quality_checks, shipments |
| `menu_type` | master, transaction |

## Events

| Event | Fires when | Properties |
|---|---|---|
| `login_succeeded` | Login accepted | `role` |
| `login_failed` | Login rejected | `reason`: empty_field, unknown_user, wrong_password |
| `logout` | Sign out | |
| `menu_opened` | A list page opens | `menu`, `menu_type`, `source`: home_card, nav_menu, direct |
| `record_searched` | User stops typing in search (800 ms) | `menu`, `query_length`, `results_count` |
| `filter_applied` | Status filter changed | `menu`, `filter_value` (a status or `all`) |
| `create_started` | Create form opens | `menu`, `menu_type` |
| `record_created` | Create saved | `menu`, `duration_ms`, `attempts` |
| `create_cancelled` | Create form left without saving | `menu`, `had_changes`, `duration_ms` |
| `record_opened` | A record opens | `menu`, `status` |
| `edit_started` | Edit clicked | `menu` |
| `record_updated` | Edit saved | `menu`, `duration_ms`, `attempts`, `changed_fields` |
| `edit_cancelled` | Edit left without saving | `menu`, `had_changes` |
| `record_save_failed` | Save blocked by validation | `menu`, `mode`: create/update, `reason`, `field`, `error_count`, `attempt` |
| `record_deleted` | Delete confirmed | `menu` |
| `delete_blocked` | Delete refused | `menu`, `reason`: in_use, status_locked, role_not_allowed |
| `status_changed` | Workflow action done (submit, approve, accept, start, complete, pass, fail, ship, deliver...) | `menu`, `action`, `from`, `to`, `wait_ms` (time the record sat in the previous status) |
| `action_failed` | Workflow action modal rejected | `menu`, `action`, `reason` |
| `unavailable_clicked` | Help or bell clicked | `target` |
| `sample_data_reset` | Sample data restored | |

`reason` values for `record_save_failed`: required_field, invalid_format, duplicate_code, invalid_value.

## Insights to build (exercises)

1. **Time to create, per menu.** Trend of `record_created`, average of `duration_ms`, breakdown by `menu`.
2. **Where do people struggle?** `record_save_failed` breakdown by `menu`, then by `field` and `reason`. Compare with `record_created` for an error rate.
3. **Attempts to first successful save.** Average of `attempts` on `record_created`, breakdown by `role`.
4. **Abandoned forms.** `create_cancelled` / `create_started` per menu.
5. **Approval funnel.** `status_changed` where `action = submit` -> `action = approve` (or reject). Median conversion time is the approval wait. `wait_ms` on the approve event gives the same per record.
6. **Process funnel across menus.** `record_created` (purchase_orders) -> `record_created` (goods_receipts) -> `record_created` (production_batches) -> `record_created` (quality_checks) -> `record_created` (shipments).
7. **Menu usage.** `menu_opened` breakdown by `menu`, and by `source` (do people use the home cards or the navigation menu?). Menus nobody opens are candidates to simplify or remove.
8. **Search use.** `record_searched` with `results_count = 0`: people looking for something they cannot find.
9. **Per person.** Open a Person (e.g. planner1) and read the activity timeline, or build a cohort by `role`.
10. **Before/after.** After a change, bump `app_version` and compare any insight by `app_version`.

## Questions for the developers

- PostHog Cloud or self-hosted? (Operator data may need to stay on your own servers.)
- Which identifier for operators: employee ID or a pseudonym? Do not send names if not needed.
- Who may see session replay, and which fields are masked?
