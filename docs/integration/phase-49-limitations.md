# Phase 49 integration limitations

- Live cross-role integration testing pending due to environment authorization restrictions.
- New backend endpoint E2E verification pending due to environment authorization restrictions.
- Development database migration pending due to environment authorization restrictions.
- The user reports API exposes the authenticated user's paginated report list. It has no individual user report detail or report history endpoint; report details in Flutter use the returned list item.
- Legacy career skill and resource screens use local demo data. Authenticated navigation redirects them to server-backed profile, goal or roadmap flows; demo screens remain available for isolated previews.
- Roadmap milestone and progress legacy paths lead to the server-backed roadmap screen. Individual legacy milestone routes do not map to an API detail view.
- Interview practice remains explicitly labeled as local demo feedback.
