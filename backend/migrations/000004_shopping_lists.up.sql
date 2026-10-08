CREATE TABLE shopping_lists (
    id bigserial PRIMARY KEY,
    owner_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT shopping_lists_name_check CHECK (
        char_length(name) BETWEEN 1 AND 100
        AND btrim(name, E' \t\n\r\f' || U&'\000B\0085\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000') <> ''
        AND name !~ U&'[\0001-\001F\007F-\009F]'
    )
);
CREATE INDEX shopping_lists_owner_id_id_idx ON shopping_lists (owner_id, id);

CREATE TABLE shopping_items (
    id bigserial PRIMARY KEY,
    list_id bigint NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
    name text NOT NULL,
    quantity numeric,
    unit text NOT NULL DEFAULT '',
    is_marked boolean NOT NULL DEFAULT false,
    CONSTRAINT shopping_items_name_check CHECK (
        char_length(name) BETWEEN 1 AND 200
        AND btrim(name, E' \t\n\r\f' || U&'\000B\0085\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000') <> ''
        AND name !~ U&'[\0001-\001F\007F-\009F]'
    ),
    CONSTRAINT shopping_items_unit_check CHECK (
        char_length(unit) <= 32 AND unit !~ U&'[\0001-\001F\007F-\009F]'
    ),
    CONSTRAINT shopping_items_quantity_check CHECK (
        quantity IS NULL OR (quantity BETWEEN 0.001 AND 999999999.999
                             AND quantity = trunc(quantity, 3))
    )
);
CREATE INDEX shopping_items_list_id_id_idx ON shopping_items (list_id, id);
