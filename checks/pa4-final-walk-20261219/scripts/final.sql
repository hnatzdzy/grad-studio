\pset pager off
\echo '-- bookings (has_final: a final link is stored; the link itself is not copied)'
select code,status,price,deposit,remaining,coalesce(final_link,'') <> '' has_final from bookings order by code;
\echo '-- payments made in the walk (seed rows pay-9xxx left out), Vietnam time'
select id,booking_code,type,amount,provider,status,to_char(created_at at time zone 'Asia/Ho_Chi_Minh','DD/MM HH24:MI') created,to_char(settled_at at time zone 'Asia/Ho_Chi_Minh','DD/MM HH24:MI') settled from payments where id !~ '^pay-9' order by created_at;
\echo '-- previews and saved choices per booking'
select p.booking_code,count(*) previews,(select count(*) from selection_photos s where s.booking_code=p.booking_code) chosen from previews p group by 1 order by 1;
\echo '-- jobs of GS-1024 and GS-1025'
select id,status from jobs where booking_code in ('GS-1024','GS-1025') order by 1;
\echo '-- editing report (handoff link not copied)'
select booking_code,reported_at is not null reported,handoff_url is not null handoff from editing_records where booking_code in ('GS-1024','GS-1025') order by 1;
\echo '-- reminders'
select id,booking_code,milestone,email_status from reminders order by 1;
\echo '-- messages added in the walk'
select seq,conversation_id,sender_id,kind from messages where seq>29 order by seq;
\echo '-- conversation of GS-1025'
select id,status from conversations where id='conv-linh-pending';
\echo '-- settings (saved by)'
select reminder_lead_hours,reminder_send_window,updated_by from settings;
\echo '-- accounts created in the walk'
select id,role,status from users where id ~ '^u-[0-9]';
