begin;
create type public.editorial_state as enum ('Research required','Source identified','Corroboration required','Fact-checked','Legal review required','Approved','Published','Correction required','Archived');
create table public.staff_permissions(user_id uuid references auth.users primary key,editor boolean default false,reviewer boolean default false,legal boolean default false,rights_reviewer boolean default false);
alter table public.staff_permissions enable row level security;
create policy see_own_roles on public.staff_permissions for select to authenticated using (user_id=auth.uid());
grant select on public.staff_permissions to authenticated;
create function public.is_staff() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.staff_permissions where user_id=auth.uid() and (editor or reviewer or legal or rights_reviewer)) $$;
create function public.can_edit() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.staff_permissions where user_id=auth.uid() and editor) $$;
create table public.cases(id text primary key,title text not null,date text not null,era text not null,institution text not null,administration text not null,category text not null,body text not null,url text not null check(url~'^https://'),source text not null,photo text,sort_order integer not null default 100);
create table public.victims(id text primary key,name text not null,birth text,date text,job text,province text,bio text,url text check(url~'^https://'),case_id text references public.cases);
create table public.case_victims(case_id text references public.cases,victim_id text references public.victims,primary key(case_id,victim_id));
create table public.sources(id text primary key,title text not null,url text not null check(url~'^https://'),tier integer not null check(tier between 1 and 3),publication_date date,retrieved_on date,verification_notes text);
create table public.administrations(id text primary key,name text not null,period text);
create table public.institutions(id text primary key,name text not null,category text);
create table public.individuals(id text primary key,name text not null);
create table public.institutional_roles(id text primary key,individual_id text references public.individuals,institution_id text references public.institutions,role text,period text,source_id text not null references public.sources);
create table public.historical_events(id text primary key,case_id text references public.cases,event_date text not null,description text not null,source_id text references public.sources);
create table public.claims(id text primary key,case_id text not null references public.cases,statement text not null,event_date text,attribution text,allegation boolean default false,conflicting_accounts text,verified_on date,check (not allegation or nullif(trim(attribution),'') is not null));
create table public.claim_sources(claim_id text references public.claims,source_id text references public.sources,passage text,page_reference text,primary key(claim_id,source_id));
create table public.evidence_documents(id text primary key,title text not null,case_id text references public.cases,source_id text references public.sources,private_path text,annotations jsonb not null default '[]');
create table public.media_assets(id text primary key,caption text not null,photographer text,copyright_holder text,source_url text not null check(source_url~'^https://'),event_date text,location text,subjects text,alt text not null,consent text,sensitive boolean not null default false,warning text,check(not sensitive or length(trim(warning))>0));
create table public.media_permissions(id text primary key,asset_id text not null references public.media_assets,licence text not null,terms_url text,approved boolean not null default false);
create table public.relationships(id text primary key,case_id text references public.cases,institution_id text references public.institutions,relation_type text not null,period text,description text not null,source_id text not null references public.sources,verification_status text not null,legal_context text);
create table public.legal_proceedings(id text primary key,case_id text references public.cases,category text not null,event_date text,summary text not null,source_id text not null references public.sources);
create table public.official_findings(id text primary key,case_id text references public.cases,proceeding_id text references public.legal_proceedings,finding text not null,source_id text not null references public.sources);
create table public.accountability_milestones(id text primary key,case_id text references public.cases,proceeding_id text references public.legal_proceedings,start_date date,end_date date,description text not null,source_id text references public.sources,check(end_date is null or end_date>=start_date));
create table public.institutional_responses(id text primary key,case_id text references public.cases,institution_id text references public.institutions,response text not null,source_id text not null references public.sources);
create table public.quotations(id text primary key,quotation text not null,attribution text not null,provenance text not null,source_id text not null references public.sources);
create table public.translations(id text primary key,record_kind text not null,record_id text not null,locale text check(locale in ('en','zu','xh','st','tn','af')),content text not null);
create table public.corrections(id text primary key,record_id text not null,decision text not null,source_url text);
create table public.editorial_reviews(id bigint generated always as identity primary key,record_kind text not null,record_id text not null,revision integer not null,review_type text check(review_type in ('editorial','legal','rights')),reviewer uuid not null references auth.users,notes text not null,reviewed_at timestamptz default now(),unique(record_kind,record_id,revision,review_type,reviewer));
create table public.audit_logs(id bigint generated always as identity primary key,record_kind text not null,record_id text,actor uuid,event text not null,before_record jsonb,after_record jsonb,created_at timestamptz default now());
create table public.publications(record_kind text not null,record_id text not null,content jsonb not null,revision integer not null,published_at timestamptz not null default now(),primary key(record_kind,record_id));
create table public.review_requests(id uuid primary key default gen_random_uuid(),request_body jsonb not null,received_at timestamptz default now());
create table public.request_limits(bucket text primary key,attempts integer not null,expires_at timestamptz not null);
-- Drafts, testimony, review requests and historical revisions stay private.
do $$ declare t text; begin foreach t in array array['audit_logs','editorial_reviews','review_requests','request_limits','publications','case_victims','claim_sources'] loop
 execute format('alter table public.%I enable row level security',t);
 if t not in ('request_limits','publications') then execute format('create policy staff_read on public.%I for select to authenticated using(public.is_staff())',t);execute format('grant select on public.%I to authenticated',t);end if;
end loop;end $$;
create policy read_released on public.publications for select using(true);
grant select on public.publications to anon,authenticated;
create function public.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.audit_logs(record_kind,record_id,actor,event,before_record,after_record) values(tg_table_name,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id'),auth.uid(),tg_op,to_jsonb(old),to_jsonb(new));return null;end $$;
create function public.guard_revision() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then new.revision:=1;new.author_id:=auth.uid();new.state:='Research required';
 else
  if new.state in ('Approved','Published') then raise exception 'Use reviewed publication workflow';end if;
  new.revision:=old.revision+1;new.author_id:=auth.uid();
 end if;return new;
end $$;
do $$ declare t text;begin foreach t in array array['cases','victims','sources','administrations','institutions','individuals','institutional_roles','historical_events','claims','evidence_documents','media_assets','media_permissions','relationships','legal_proceedings','official_findings','accountability_milestones','institutional_responses','quotations','translations','corrections'] loop
 execute format('alter table public.%I add column state public.editorial_state default ''Research required'', add column revision integer not null default 1, add column author_id uuid, add column review_due date, add column requires_legal boolean not null default false',t);
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy staff_read on public.%I for select to authenticated using(public.is_staff())',t);
 execute format('create policy draft_insert on public.%I for insert to authenticated with check(public.can_edit())',t);
 execute format('create policy draft_edit on public.%I for update to authenticated using(public.can_edit()) with check(public.can_edit())',t);
 execute format('grant select,insert,update on public.%I to authenticated',t);
 execute format('create trigger guard before insert or update on public.%I for each row execute function public.guard_revision()',t);
 execute format('create trigger record_audit after insert or update or delete on public.%I for each row execute function public.audit_change()',t);
end loop;end $$;
do $$ declare t text; begin foreach t in array array['claim_sources','case_victims'] loop
 execute format('create policy staff_link on public.%I for insert to authenticated with check(public.can_edit())',t);
 execute format('grant insert on public.%I to authenticated',t);
 execute format('create trigger link_audit after insert or update or delete on public.%I for each row execute function public.audit_change()',t);end loop;end $$;
-- A review signs the exact content packet, including evidence dependencies.
create function public.edition_packet(kind text,rid text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare rec jsonb;links jsonb;begin
 if kind not in ('cases','victims','claims','sources','media_assets','media_permissions','evidence_documents','legal_proceedings','accountability_milestones','quotations','corrections','translations','official_findings','institutional_responses','relationships','historical_events') then raise exception 'Unsupported record';end if;
 execute format('select to_jsonb(t) from public.%I t where id=$1',kind) into rec using rid;
 if rec is null then raise exception 'Unknown record';end if;
 if kind='cases' or kind='claims' then select jsonb_agg(jsonb_build_object('claim',to_jsonb(c),'sources',(select jsonb_agg(to_jsonb(s)||jsonb_build_object('passage',cs.passage) order by s.id) from public.claim_sources cs join public.sources s on s.id=cs.source_id where cs.claim_id=c.id)) order by c.id) into links from public.claims c where (kind='cases' and c.case_id=rid) or(kind='claims' and c.id=rid);
 elsif kind='media_assets' then select jsonb_agg(to_jsonb(m) order by m.id) into links from public.media_permissions m where m.asset_id=rid;
 end if;return jsonb_build_object('record',rec,'links',links);
end $$;
alter table public.editorial_reviews add column packet_hash text not null;
create function public.review_record(kind text,rid text,review_kind text,note text,expected_revision integer) returns void language plpgsql security definer set search_path='' as $$
declare packet jsonb; rec jsonb; allowed boolean;begin
 select case review_kind when 'editorial' then reviewer when 'rights' then rights_reviewer when 'legal' then legal else false end into allowed from public.staff_permissions where user_id=auth.uid();
 if allowed is not true then raise exception 'Review permission required';end if;
 packet:=public.edition_packet(kind,rid);rec:=packet->'record';
 if nullif(rec->>'author_id','')::uuid=auth.uid() then raise exception 'Independent review required';end if;
 if expected_revision<>(rec->>'revision')::int then raise exception 'Record changed';end if;
 if trim(note)='' then raise exception 'Review notes required';end if;
 insert into public.editorial_reviews(record_kind,record_id,revision,review_type,reviewer,notes,packet_hash) values(kind,rid,expected_revision,review_kind,auth.uid(),note,md5(packet::text));
end $$;
create function public.release_record(kind text,rid text,expected_revision integer) returns void language plpgsql security definer set search_path='' as $$
declare packet jsonb;rec jsonb;link jsonb;needed text[]:=array['editorial'];k text;begin
 if not exists(select 1 from public.staff_permissions where user_id=auth.uid() and reviewer) then raise exception 'Publication permission required';end if;
 packet:=public.edition_packet(kind,rid);rec:=packet->'record';
 if (rec->>'revision')::int<>expected_revision then raise exception 'Record changed';end if;
 if rec->>'state'='Archived' then raise exception 'Archived record';end if;
 if kind in ('cases','claims') then
  if jsonb_typeof(packet->'links')<>'array' or packet->'links'='null'::jsonb then raise exception 'Claim required';end if;
  for link in select jsonb_array_elements(packet->'links') loop
   if link->'sources'='null'::jsonb or jsonb_array_length(link->'sources')=0 then raise exception 'Every claim needs a source';end if;
   if (link->'claim'->>'allegation')::boolean then needed:=needed||array['legal'];end if;
  end loop;
 end if;
 if (rec->>'requires_legal')::boolean then needed:=needed||array['legal'];end if;
 if kind='media_assets' then
  if not exists(select 1 from public.media_permissions where asset_id=rid and approved) then raise exception 'Rights approval required';end if;needed:=needed||array['rights'];
  if (rec->>'sensitive')::boolean then needed:=needed||array['legal'];end if;
 end if;
 foreach k in array needed loop if not exists(select 1 from public.editorial_reviews where record_kind=kind and record_id=rid and revision=expected_revision and review_type=k and packet_hash=md5(packet::text)) then raise exception 'Missing current % review',k;end if;end loop;
 insert into public.publications(record_kind,record_id,content,revision) values(kind,rid,(rec-array['private_path','author_id','review_due','requires_legal','conflicting_accounts'])||jsonb_build_object('state','Published'),expected_revision) on conflict(record_kind,record_id) do update set content=excluded.content,revision=excluded.revision,published_at=now();
end $$;
create trigger release_audit after insert or update or delete on public.publications for each row execute function public.audit_change();
create trigger review_audit after insert on public.editorial_reviews for each row execute function public.audit_change();
create function public.withdraw_record(kind text,rid text,reason text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not exists(select 1 from public.staff_permissions where user_id=auth.uid() and reviewer) or length(trim(reason))<5 then raise exception 'Reviewer and withdrawal reason required';end if;
 delete from public.publications where record_kind=kind and record_id=rid;
 insert into public.audit_logs(record_kind,record_id,actor,event,after_record) values(kind,rid,auth.uid(),'WITHDRAW',jsonb_build_object('reason',reason));
end $$;
create function public.submit_review_request(bucket_key text,request_body jsonb) returns void language plpgsql security definer set search_path='' as $$ declare n int;begin
 delete from public.request_limits where expires_at<now();insert into public.request_limits values(bucket_key,1,now()+interval '1 day') on conflict(bucket) do update set attempts=public.request_limits.attempts+1 returning attempts into n;
 if n>5 then raise exception 'rate limit';end if;
 insert into public.review_requests(request_body) values(request_body);
end $$;
revoke all on function public.edition_packet(text,text),public.submit_review_request(text,jsonb),public.review_record(text,text,text,text,integer),public.release_record(text,text,integer),public.withdraw_record(text,text,text) from public,anon,authenticated;
grant execute on function public.submit_review_request(text,jsonb) to service_role;
grant execute on function public.review_record(text,text,text,text,integer),public.release_record(text,text,integer),public.withdraw_record(text,text,text) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('unpublished','unpublished',false,16777216,array['application/pdf','image/jpeg','image/png','image/webp','text/plain']),('approved-assets','approved-assets',true,16777216,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict(id) do nothing;
create policy read_private_objects on storage.objects for select to authenticated using(bucket_id='unpublished' and public.is_staff());
create policy upload_private_objects on storage.objects for insert to authenticated with check(bucket_id='unpublished' and public.can_edit());
commit;
-- Remove provider default TRUNCATE grants, which do not consult row policies.
do $$ declare t text;begin foreach t in array array['staff_permissions','cases','victims','case_victims','sources','claim_sources','claims','institutions','individuals','institutional_roles','historical_events','administrations','media_assets','media_permissions','relationships','legal_proceedings','official_findings','accountability_milestones','institutional_responses','quotations','translations','corrections','evidence_documents','editorial_reviews','audit_logs','publications','review_requests','request_limits'] loop execute format('revoke truncate,references,trigger,delete on public.%I from anon,authenticated',t);end loop;end $$;
create index searchable_releases on public.publications using gin(to_tsvector('english',coalesce(content->>'title','')||' '||coalesce(content->>'body','')||' '||coalesce(content->>'institution','')));
create function public.search_cases(terms text) returns setof jsonb language sql stable security invoker set search_path='' as $$
 select p.content from public.publications p where p.record_kind='cases' and
 to_tsvector('english',coalesce(p.content->>'title','')||' '||coalesce(p.content->>'body','')||' '||coalesce(p.content->>'institution','')) @@ websearch_to_tsquery('english',left(terms,200))
 order by p.record_id limit 250;
$$;
grant execute on function public.search_cases(text) to anon,authenticated;
