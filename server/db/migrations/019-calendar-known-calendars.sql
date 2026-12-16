-- A customer may connect a different Google account and later return to the first one. The ids of
-- the GradStudio calendars the server created for them are remembered, so going back to an
-- account reuses its calendar instead of creating a second one.
ALTER TABLE calendar_links ADD COLUMN known_calendars text[] NOT NULL DEFAULT '{}';
UPDATE calendar_links SET known_calendars = ARRAY[calendar_id] WHERE calendar_id IS NOT NULL;

-- The callback only exchanges the code. The encrypted refresh token waits here until the same
-- signed-in customer confirms; 'claimed' marks a state that is being exchanged right now.
ALTER TABLE calendar_consents ADD COLUMN ciphertext text;
