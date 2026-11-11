-- The bank account investors transfer subscription money to, shown on the bank-transfer step. Until now it came from
-- server configuration (whose defaults were placeholders); admins now keep it in Admin → Receiving account. Single row.
CREATE TABLE receiving_account (
    id              SMALLINT     PRIMARY KEY CHECK (id = 1),
    account_name    VARCHAR(120) NOT NULL,
    account_number  VARCHAR(18)  NOT NULL,
    ifsc            CHAR(11)     NOT NULL,
    bank_name       VARCHAR(80)  NOT NULL,
    branch          VARCHAR(80)  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL,
    updated_by      UUID         REFERENCES users (id)
);

INSERT INTO receiving_account (id, account_name, account_number, ifsc, bank_name, branch, updated_at)
VALUES (1, 'MITTIMONEY ESTATES PRIVATE LIMITED', '45922499999999', 'DCBL0000459', 'DCB Bank', 'Indirapuram, Ghaziabad', now());
