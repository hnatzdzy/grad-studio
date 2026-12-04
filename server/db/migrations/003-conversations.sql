-- Conversations, their messages and the proposed times.
-- Serves conversations-customer.md and conversations-admin.md; notifications-admin.md reads them.

CREATE TABLE conversations (
  id                  text PRIMARY KEY CHECK (id ~ '^conv-[a-z0-9-]+$'),
  customer_id         text NOT NULL REFERENCES users (id),
  status              text NOT NULL
    CHECK (status IN ('Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  -- The one proposal that can still be answered or booked; a new proposal replaces it.
  current_proposal_id text
);
CREATE INDEX conversations_customer_idx ON conversations (customer_id);

-- A snapshot of the offer when it was sent: package, total price, photo count, extras, milestones.
-- items: [{ "label", "resources": ["staff:mai"], "start", "end" }], times ISO 8601 +07:00.
CREATE TABLE proposals (
  id              text PRIMARY KEY CHECK (id ~ '^prop-[a-z0-9-]+$'),
  conversation_id text NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  package_id      text NOT NULL REFERENCES packages (id),
  package_name    text NOT NULL,
  price           integer NOT NULL CHECK (price > 0),
  edited_photos   integer NOT NULL CHECK (edited_photos > 0),
  extras          text[] NOT NULL DEFAULT '{}',
  headcount       integer CHECK (headcount BETWEEN 1 AND 100),
  makeup_required boolean NOT NULL,
  items           jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) BETWEEN 1 AND 10),
  created_by      text NOT NULL REFERENCES users (id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  answered_at     timestamptz
);
CREATE INDEX proposals_conversation_idx ON proposals (conversation_id);

ALTER TABLE conversations
  ADD CONSTRAINT conversations_current_proposal_fkey
  FOREIGN KEY (current_proposal_id) REFERENCES proposals (id) DEFERRABLE INITIALLY DEFERRED;

-- seq gives the order of the chat; sent_at is what the contract shows.
CREATE TABLE messages (
  seq             bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  id              text PRIMARY KEY CHECK (id ~ '^msg-[a-z0-9-]+$'),
  conversation_id text NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_id       text NOT NULL REFERENCES users (id),
  sent_at         timestamptz NOT NULL,
  kind            text NOT NULL CHECK (kind IN ('text', 'bookingRequest', 'proposal', 'proposalAnswer')),
  text            text NOT NULL,
  -- bookingRequest: { shootType, preferredStart, extras, packageId, package, headcount? }
  request         jsonb,
  proposal_id     text REFERENCES proposals (id),
  decision        text CHECK (decision IN ('accepted', 'declined')),
  CHECK ((kind = 'bookingRequest') = (request IS NOT NULL)),
  CHECK ((kind IN ('proposal', 'proposalAnswer')) = (proposal_id IS NOT NULL)),
  CHECK ((kind = 'proposalAnswer') = (decision IS NOT NULL))
);
CREATE INDEX messages_conversation_idx ON messages (conversation_id, seq);

-- Ids for rows created through the API: conv-<n>, prop-<n>, msg-<n>.
CREATE SEQUENCE conversation_number_seq START 1;
CREATE SEQUENCE proposal_number_seq START 1;
CREATE SEQUENCE message_number_seq START 1;
