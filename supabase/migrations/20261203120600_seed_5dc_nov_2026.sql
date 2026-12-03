-- Config for the 5DC November 2026 launch, copied from the legacy PS_CONFIG, plus the Whop product and plan
-- list from the "Whop Products" tab (read Dec 3, 2026). This is a data migration so the remote project gets
-- exactly the same rows. Safe to run twice: every insert skips rows that already exist.
-- Times are written in UK time (Europe/London), as in legacy. In November UK time equals UTC.

do $$
declare
  l uuid;
  r1 uuid;
  r2 uuid;
  p_vip uuid;
  p_friend uuid;
  p_general uuid;
  p_upgrade uuid;
  p_initiate uuid;
  p_master uuid;
  p_council uuid;
  p_resit uuid;
  o_initiate uuid;
  o_master uuid;
  o_council uuid;
  o_qafc uuid;
  o_emf uuid;
begin
  -- Launch
  insert into config.launches (
    slug, name, ghl_launch_label, timezone, promo_starts_at, board_closes_at, board_closes_text,
    qualify_tickets, points_per_optin, points_per_vip_ticket, replay_opens_at, replay_warning,
    refund_window_ends_at, is_current, status
  ) values (
    '5dc-nov-2026', '5DC November 2026', '5DC November 2026', 'Europe/London',
    '2026-11-02 00:00 Europe/London', '2026-11-16 16:00 Europe/London',
    'Monday 16 November 2026, 4pm UK (11:00 ET)',
    25, 1, 30, '2026-11-15 19:00 UTC',
    'Please do not send traffic to the Replay page before November 15th, 11 AM PT / 2 PM ET.',
    '2026-12-17 00:00 Europe/London', true, 'closed'
  )
  on conflict (slug) do nothing;
  select id into l from config.launches where slug = '5dc-nov-2026';

  -- Webinar sessions
  insert into config.launch_sessions (launch_id, short, title, event_label, registered_before, session_date, sort_order) values
    (l, 'Feeder', 'Feeder Webinar (Nov 11)', 'Feeder Webinar Registered', '2026-11-11 17:00 Europe/London', '2026-11-11', 1),
    (l, 'Encore 1', 'Encore 1 (Nov 12)', 'Feeder Webinar Registered (Encore 1)', '2026-11-12 17:00 Europe/London', '2026-11-12', 2),
    (l, 'Encore 2', 'Encore 2 (Nov 15)', 'Feeder Webinar Registered (Encore 2)', null, '2026-11-15', 3)
  on conflict (launch_id, short) do nothing;

  -- Multiplier windows. Each runs from its start up to the next start.
  if not exists (select 1 from config.multiplier_windows where launch_id = l) then
    insert into config.multiplier_windows (launch_id, starts_at, ends_at, multiplier, label) values
      (l, '2026-11-02 00:00 Europe/London', '2026-11-09 00:00 Europe/London', 1, '2 to 8 Nov'),
      (l, '2026-11-09 00:00 Europe/London', '2026-11-13 00:00 Europe/London', 2, '9 to 12 Nov'),
      (l, '2026-11-13 00:00 Europe/London', '2026-11-15 00:00 Europe/London', 3, '13 to 14 Nov'),
      (l, '2026-11-15 00:00 Europe/London', '2026-11-16 16:00 Europe/London', 5, '15 Nov to deadline');
  end if;

  -- Flash bonus rounds and tiers
  insert into config.flash_rounds (launch_id, code, label, starts_at, ends_at) values
    (l, 'r1', 'Round 1: Feeder and Encore 1', '2026-11-02 00:00 Europe/London', '2026-11-12 17:00 Europe/London'),
    (l, 'r2', 'Round 2: Encore 2', '2026-11-12 17:00 Europe/London', '2026-11-15 17:00 Europe/London')
  on conflict (launch_id, code) do nothing;
  select id into r1 from config.flash_rounds where launch_id = l and code = 'r1';
  select id into r2 from config.flash_rounds where launch_id = l and code = 'r2';
  insert into config.flash_tiers (round_id, target, slots, amount_cents) values
    (r1, 250, 10, 10000),
    (r1, 500, 4, 25000),
    (r2, 75, 8, 10000),
    (r2, 150, 2, 35000)
  on conflict (round_id, target) do nothing;

  -- Leaderboard prizes
  insert into config.prizes (launch_id, place, amount_cents) values
    (l, 1, 600000), (l, 2, 400000), (l, 3, 250000), (l, 4, 160000), (l, 5, 140000),
    (l, 6, 120000), (l, 7, 100000), (l, 8, 90000), (l, 9, 70000), (l, 10, 70000)
  on conflict (launch_id, place) do nothing;

  -- Key dates
  if not exists (select 1 from config.key_dates where launch_id = l) then
    insert into config.key_dates (launch_id, on_date, dow, body, is_last, sort_order) values
      (l, '2026-11-02', 'Mon', 'Promo opens · points start', false, 1),
      (l, '2026-11-09', 'Mon', 'Go-live · Show-Up Sprint 12:00', false, 2),
      (l, '2026-11-11', 'Wed', 'Feeder webinar 12:00', false, 3),
      (l, '2026-11-12', 'Thu', 'Encore, live 12:00', false, 4),
      (l, '2026-11-13', 'Fri', 'Replay · AMA Rush opens', false, 5),
      (l, '2026-11-14', 'Sat', 'AMA with Peter 12:00', false, 6),
      (l, '2026-11-15', 'Sun', 'Last-chance class 12:00', false, 7),
      (l, '2026-11-16', 'Mon', 'Ticket deadline 11:00 · board closes', true, 8);
  end if;

  -- Point rules shown to partners
  if not exists (select 1 from config.point_rule_texts where launch_id = l) then
    insert into config.point_rule_texts (launch_id, sort_order, body) values
      (l, 1, '1 point per new Free Webinar opt-in (once per unique contact, first partner code on the contact gets the credit)'),
      (l, 2, '30 points per VIP ticket (refunded tickets lose their points)'),
      (l, 3, 'Nov 2 to Nov 8: 1x (1 per opt-in, 30 per ticket)'),
      (l, 4, 'Nov 9 to Nov 12: 2x (2 per opt-in, 60 per ticket)'),
      (l, 5, 'Nov 13 to Nov 14: 3x (3 per opt-in, 90 per ticket)'),
      (l, 6, 'Nov 15 to Nov 16 at 4pm UK: 5x (5 per opt-in, 150 per ticket)'),
      (l, 7, 'Before Nov 2 or after the board closes: 0 points'),
      (l, 8, 'Prizes go to the top 10 partners with 25 or more non-refunded VIP tickets. Ties go to the partner with more VIP tickets.'),
      (l, 9, 'Flash bonus, Round 1 (Feeder and Encore 1, Nov 2 to Nov 12, 5pm UK): $100 to the first 10 partners to reach 250 opt-ins, $250 to the first 4 to reach 500.'),
      (l, 10, 'Flash bonus, Round 2 (Encore 2, Nov 12, 5pm to Nov 15, 5pm UK): $100 to the first 8 partners to reach 75 opt-ins, $350 to the first 2 to reach 150. Flash prizes stack with each other and with leaderboard prizes.');
  end if;

  -- Partner FAQ. Items 1 and 9 carry the approved fix: points use UK time, not Eastern Time.
  if not exists (select 1 from config.faq_items where launch_id = l) then
    insert into config.faq_items (launch_id, sort_order, question, answer) values
      (l, 1, 'I mailed my list before November 2. Do those sign-ups count?',
        'Yes. Sign-ups count if the person registers on or after Monday, November 2, at 12:00 a.m. UK time (7:00 p.m. ET on Sunday, November 1). Points are based on when they register, not when you sent your email.'),
      (l, 2, 'Someone on my list registered before November 2. Do I get anything?',
        'There are no opt-in points or flash-round progress for registrations before November 2. However, if they buy a VIP ticket during the promotion and your code is the first one they contact, you’ll receive 30 ticket points, which count toward your 25-ticket requirement.'),
      (l, 3, 'I’m in the top 10. Why haven’t I won a prize?',
        'You need at least 25 non-refunded VIP tickets to qualify. Until then, your place is skipped and goes to the next qualified partner.'),
      (l, 4, 'What happens if a buyer gets a refund?',
        'The points for that ticket are removed. Refunds continue to update the standings through December 16, and prizes are based on the final standings after refunds are accounted for.'),
      (l, 5, 'When will I get paid?',
        'Leaderboard and flash prizes are expected to be paid around December 16, after the 30-day refund window. Your ticket commission is paid separately.'),
      (l, 6, 'Do flash prizes stack with my leaderboard prize?',
        'Yes. Flash prizes are awarded in addition to leaderboard prizes, and you can win in more than one round.'),
      (l, 7, 'Why don’t live attendees or deposits count?',
        'Attendance data may take up to two hours to reach the system, and deposits are recorded later. The leaderboard shows the information available in real time.'),
      (l, 8, 'How often does the leaderboard update?',
        'It updates within about five minutes. You’ll also receive a daily email at 8:00 a.m. ET, or at 10:00 a.m. ET on class days.'),
      (l, 9, 'Which time zone is used?',
        'Points, multipliers, flash rounds and the board close all use UK time. Email times are in Eastern Time. In November, UK time is five hours ahead of Eastern Time.');
  end if;

  -- Whop products
  insert into config.products (whop_product_id, name, category, is_vip, is_front_end, is_back_end) values
    ('prod_m6GsbVIqmVq6c', 'VIP Ticket', 'vip_ticket', true, true, false),
    ('prod_e6HR8Phg4ARrS', 'Bring a Friend Upgrade ($10, one extra ticket)', 'vip_ticket', true, true, false),
    ('prod_vyRvRaVu1tQVa', 'General Admission Ticket', 'general_ticket', false, true, false),
    ('prod_dvZPSUXj3ZkUX', 'VIP Ticket Upgrade (from General)', 'vip_upgrade', false, true, false),
    ('prod_xdMApHFQfTWT3', 'Initiate Deposit', 'be_product', false, false, true),
    ('prod_bNepcuD5jlpaj', 'Master Deposit', 'be_product', false, false, true),
    ('prod_iEJCBdJJP58kP', 'Council Deposit', 'be_product', false, false, true),
    ('prod_tANzGiWNWLc6D', 'Re-sits (QAFC and EMF)', 'be_product', false, false, true)
  on conflict (whop_product_id) do nothing;
  select id into p_vip from config.products where whop_product_id = 'prod_m6GsbVIqmVq6c';
  select id into p_friend from config.products where whop_product_id = 'prod_e6HR8Phg4ARrS';
  select id into p_general from config.products where whop_product_id = 'prod_vyRvRaVu1tQVa';
  select id into p_upgrade from config.products where whop_product_id = 'prod_dvZPSUXj3ZkUX';
  select id into p_initiate from config.products where whop_product_id = 'prod_xdMApHFQfTWT3';
  select id into p_master from config.products where whop_product_id = 'prod_bNepcuD5jlpaj';
  select id into p_council from config.products where whop_product_id = 'prod_iEJCBdJJP58kP';
  select id into p_resit from config.products where whop_product_id = 'prod_tANzGiWNWLc6D';

  -- Back end offers and package prices
  insert into config.offers (launch_id, name, kind, package_price_cents, never_credit_partner, sort_order) values
    (l, 'Initiate Deposit', 'deposit', 199700, false, 1),
    (l, 'Master Deposit', 'deposit', 899700, false, 2),
    (l, 'Council Deposit', 'deposit', 2999700, false, 3),
    (l, 'QAFC Re-sit', 'resit', 49700, true, 4),
    (l, 'EMF Re-sit', 'resit', 99700, true, 5)
  on conflict (launch_id, name) do nothing;
  select id into o_initiate from config.offers where launch_id = l and name = 'Initiate Deposit';
  select id into o_master from config.offers where launch_id = l and name = 'Master Deposit';
  select id into o_council from config.offers where launch_id = l and name = 'Council Deposit';
  select id into o_qafc from config.offers where launch_id = l and name = 'QAFC Re-sit';
  select id into o_emf from config.offers where launch_id = l and name = 'EMF Re-sit';

  -- Balance offers, recognised by GHL event name
  insert into config.balance_offers (launch_id, name, ghl_event_text, never_credit_partner, hidden, sort_order) values
    (l, 'Initiate', 'Backend Sale - Initiate', false, false, 1),
    (l, 'Master', 'Backend Sale - Master', false, false, 2),
    (l, 'Council', 'Backend Sale - Council', false, false, 3),
    (l, 'QAFC Re-sit', 'Backend Sale - QAFC Re-sit', true, true, 4),
    (l, 'EMF Re-sit', 'Backend Sale - EMF Re-sit', true, true, 5)
  on conflict (launch_id, name) do nothing;

  -- Whop plans
  insert into config.plans (whop_plan_id, product_id, name, offer_id, price_cents, is_paid_media_plan, is_archived) values
    ('plan_qTTVkyXVqJDz3', p_vip, 'VIP Ticket Aff OTO Upsell', null, null, false, false),
    ('plan_Td41mALVdC8Gi', p_vip, 'VIP Ticket Aff Webinar CTA', null, null, false, false),
    ('plan_TMEilHHWmVtoJ', p_vip, 'VIP Ticket Aff Replay Page', null, null, false, false),
    ('plan_dKB1eKV0WyQSm', p_vip, '5DC VIP TICKET - Add Your Friend ($37)', null, 3700, false, false),
    ('plan_GQeZEMNjCEsuy', p_vip, 'VIP Ticket Paid OTO Upsell', null, null, true, false),
    ('plan_N7SAl3mBic89j', p_vip, 'VIP Ticket Paid Replay Page', null, null, true, false),
    ('plan_2iGsKEprQxgop', p_vip, '[ARCHIVED] 5DC VIP TICKET - Add Your Friend (Paid funnel)', null, null, false, true),
    ('plan_5zvpRy1XZpmHG', p_general, '5DC General Ticket - $27', null, 2700, false, false),
    ('plan_JUAsOJacA8JdU', p_friend, '$10 bring a friend (from $27 ticket to 2-ticket bundle)', null, 1000, false, false),
    ('plan_ChL2PgfkTcn1T', p_upgrade, '5DC VIP Ticket Upgrade', null, null, false, false),
    ('plan_8MSvX9PruASFp', p_initiate, 'Initiate Deposit $497', o_initiate, 49700, false, false),
    ('plan_XWvcWwaPoBVws', p_master, 'Master Deposit $497', o_master, 49700, false, false),
    ('plan_AHqg7uL19rgSL', p_council, 'Council Deposit $4,997', o_council, 499700, false, false),
    ('plan_0OijCtT9RpWKN', p_resit, 'QAFC Re-sit $497', o_qafc, 49700, false, false),
    ('plan_xLlTIItw8Gxx3', p_resit, 'EMF Re-sit $997', o_emf, 99700, false, false)
  on conflict (whop_plan_id) do nothing;

  -- Ticket rules: the bundle counts as 2 tickets. Legacy finds it by the $36.99 amount on any VIP product,
  -- new data by its plan.
  if not exists (select 1 from config.ticket_rules where launch_id = l) then
    insert into config.ticket_rules (launch_id, product_id, plan_id, amount_cents, tickets, note) values
      (l, null, null, 3699, 2, 'Legacy bundle rule: a VIP payment of $36.99 is 2 tickets. Kept so legacy imports match.'),
      (l, p_vip, (select id from config.plans where whop_plan_id = 'plan_dKB1eKV0WyQSm'), null, 2,
        'Bundle plan "Add Your Friend" at $37 is 2 tickets.');
  end if;

  -- Attribution source rules
  insert into config.source_rules (launch_id, kind, value, match, sort_order) values
    (l, 'internal_code', 'petersage_5dc_w', 'exact', 1),
    (l, 'paid_code', 'paid_5dc_w', 'exact', 1),
    (l, 'paid_utm_source', 'paid', 'exact', 1),
    (l, 'own_channel', '5dc-w-petersage', 'prefix_dash', 1),
    (l, 'own_channel', 'trainer-referral', 'prefix_dash', 2),
    (l, 'own_channel', 'webinar-offer', 'prefix_dash', 3),
    (l, 'own_channel', 'organic', 'prefix_dash', 4),
    (l, 'own_channel', 'activecampaign', 'prefix_dash', 5),
    (l, 'own_channel', 'email', 'prefix_dash', 6),
    (l, 'own_channel', 'facebook', 'prefix_dash', 7),
    (l, 'own_channel', 'usm-breakthrough-call', 'prefix_dash', 8),
    (l, 'older_code_regex', '^5dc-w-|_5dc_w$', 'regex', 1)
  on conflict (launch_id, kind, value) do nothing;

  -- Paid ads
  insert into config.paid_ad_exclusions (launch_id, campaign_name) values (l, 'Triton_Test')
  on conflict (launch_id, campaign_name) do nothing;
  insert into config.paid_baselines (
    launch_id, label, spend_cents, fe_revenue_cents, deposits_cents, backend_cents, lead_to_vip, vip_to_deposit, deposit_to_backend
  ) values (l, 'June Event', 10441500, 5868800, 13385500, 21033400, 0.17, 0.10, 0.92)
  on conflict (launch_id, label) do nothing;

  -- Partner groups. Members are created by code here and filled in by the Partner List import.
  insert into core.partners (code, display_name) values
    ('spells_5dc_w', 'Spellsology'), ('braintr_5dc_w', 'Brain Trust'), ('ignitvi_5dc_w', 'Ignite Vision'),
    ('numerd_5dc_w', 'Numerologist'), ('astrotv_5dc_w', 'Astrology'),
    ('inspi_5dc_w', 'Inspire3'), ('mindmo_5dc_w', 'Mind Movies')
  on conflict (code) do nothing;
  insert into core.partner_groups (launch_id, name) values (l, 'SBI Group'), (l, 'NA Group'), (l, 'IM Group')
  on conflict (launch_id, name) do nothing;
  insert into core.partner_group_members (group_id, partner_id, display_name)
  select pg.id, p.id, m.display_name
  from (values
    ('SBI Group', 'spells_5dc_w', 'Spellsology'), ('SBI Group', 'braintr_5dc_w', 'Brain Trust'),
    ('SBI Group', 'ignitvi_5dc_w', 'Ignite Vision'),
    ('NA Group', 'numerd_5dc_w', 'Numerologist'), ('NA Group', 'astrotv_5dc_w', 'Astrology'),
    ('IM Group', 'inspi_5dc_w', 'Inspire3'), ('IM Group', 'mindmo_5dc_w', 'Mind Movies')
  ) as m (group_name, code, display_name)
  join core.partner_groups pg on pg.launch_id = l and pg.name = m.group_name
  join core.partners p on p.code = m.code
  on conflict (group_id, partner_id) do nothing;

  -- Recompute state for the launch
  insert into derived.recompute_state (launch_id, is_dirty) values (l, true)
  on conflict (launch_id) do nothing;
end
$$;

-- Settings shared by every launch

insert into config.test_filters (kind, value) values
  ('partner_prefix', 'far-test'),
  ('email_domain', 'test.com'),
  ('name_regex', '\btest\b')
on conflict (kind, value) do nothing;

insert into config.previous_promos (label, ends_month, sort_order) values
  ('Oct 2025', '2025-12-01', 1),
  ('Feb 2026', '2026-04-01', 2),
  ('June 2026', null, 3)
on conflict (label) do nothing;

insert into config.app_settings (key, value, description) values
  ('site_name', '"Peter Sage 5DC Promo Dashboard"', 'Name shown in the app.'),
  ('logo_url', '"https://assets.cdn.filesafe.space/uYPgxTiaL6ckdmHOie60/media/6643f0a773711ad7cd2cc98e.png"', 'Peter Sage logo.'),
  ('home_icon_url', '"https://assets.cdn.filesafe.space/uYPgxTiaL6ckdmHOie60/media/6643f0a773711ad7cd2cc98e.png"', 'Home screen icon (square logo on a white tile).'),
  ('home_name', '"Peter 5DC"', 'Name under the home screen icon.'),
  ('ghl_contact_base_url', '"https://app.gohighlevel.com/v2/location/uYPgxTiaL6ckdmHOie60/contacts/detail/"', 'Start of a GHL contact link. The contact ID is added to the end. Exec only.')
on conflict (key) do nothing;

insert into ingest.sources (name, is_active, secret_name) values
  ('ghl', true, 'GHL_WEBHOOK_SECRET'),
  ('whop', true, 'WHOP_WEBHOOK_SECRET'),
  ('zapier', true, 'ZAPIER_WEBHOOK_SECRET'),
  ('legacy_import', true, null),
  ('admin', true, null)
on conflict (name) do nothing;
