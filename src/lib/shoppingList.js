
import { supabase } from "./supabase";

import { shoppingCategories } from "../utils/recipes";

// Retrieve the user's ongoing shopping list
export async function getShoppingList(userId) {
  const { data, error } = await supabase
    .from("shopping_lists")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  return data;
}

// Retrieve or create the user's shopping list
export async function getOrCreateShoppingList(userId) {
  const existingList = await getShoppingList(userId);

  if (existingList) {
    return existingList;
  }

  const { data, error } = await supabase
    .from("shopping_lists")
    .upsert(
      {
        user_id: userId,
      },
      {
        onConflict: "user_id",
        ignoreDuplicates: true,
      }
    )
    .select("*")
    .maybeSingle();

  if (error) throw error;

  if (data) return data;

  const list = await getShoppingList(userId);

  if (!list) {
    throw new Error(
      "Unable to create your shopping list."
    );
  }

  return list;
}

// Retrieve all shopping list items
export async function getShoppingListItems(
  userId,
  listId
) {
  const { data, error } = await supabase
    .from("shopping_list_items")
    .select("*")
    .eq("user_id", userId)
    .eq("shopping_list_id", listId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data ?? [];
}

// Validate shopping list items
function validateShoppingItem(item) {
  const name = String(item.name ?? "").trim();

  if (!name) {
    throw new Error("Please enter an item name.");
  }

  const category =
    item.shopping_category || "other";

  const validCategory = shoppingCategories.some(
    (option) => option.value === category
  );

  if (!validCategory) {
    throw new Error(
      "Please select a valid shopping category."
    );
  }

  return {
    name,
    quantity: String(item.quantity ?? "").trim(),
    shopping_category: category,
  };
}

// Add a manually entered shopping item
export async function addShoppingItem(
  userId,
  listId,
  item
) {
  const values = validateShoppingItem(item);

  const { data, error } = await supabase
    .from("shopping_list_items")
    .insert({
      ...values,

      user_id: userId,
      shopping_list_id: listId,

      source_type: "manual",

      sources: [
        {
          type: "manual",
          name: "Manually added",
        },
      ],

      is_edited: false,
      sort_order: item.sort_order ?? 0,
    })
    .select("*")
    .single();

  if (error) throw error;

  return data;
}

// Edit an existing shopping item
export async function updateShoppingItem(
  userId,
  listId,
  itemId,
  item
) {
  const values = validateShoppingItem(item);

  const { data, error } = await supabase
    .from("shopping_list_items")
    .update({
      ...values,

      is_edited: true,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("shopping_list_id", listId)
    .eq("id", itemId)
    .select("*")
    .single();

  if (error) throw error;

  return data;
}

// Delete an individual shopping item
export async function deleteShoppingItem(
  userId,
  listId,
  itemId
) {
  const { error } = await supabase
    .from("shopping_list_items")
    .delete()
    .eq("user_id", userId)
    .eq("shopping_list_id", listId)
    .eq("id", itemId)
    .select("id")
    .single();

  if (error) throw error;
}

// Add ingredients and foods from a weekly meal plan
export async function importShoppingItems(
  userId,
  listId,
  weekStart,
  items
) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("No shopping items selected.");
  }

  const generatedItems = items.map(
    (item, index) => {
      const values = validateShoppingItem(item);

      if (
        !["recipe", "food"].includes(
          item.source_type
        )
      ) {
        throw new Error(
          "Invalid generated item source."
        );
      }

      return {
        ...values,
        source_type: item.source_type,
        sources: Array.isArray(item.sources)
          ? item.sources
          : [],
        sort_order: index,
      };
    }
  );

  const { error } = await supabase.rpc(
    "import_shopping_items",
    {
      p_list_id: listId,
      p_week_start: weekStart,
      p_items: generatedItems,
    }
  );

  if (error) throw error;

  const [list, updatedItems] = await Promise.all([
    getShoppingList(userId),
    getShoppingListItems(userId, listId),
  ]);

  return {
    list,
    items: updatedItems,
  };
}

// Check whether a meal plan has already been imported
export function hasImportedWeek(list, weekStart) {
  return (
    list?.imported_weeks ?? []
  ).includes(weekStart);
}

// Clear the shopping list when finished
export async function clearShoppingList(
  userId,
  listId
) {
  const { error } = await supabase.rpc(
    "clear_shopping_list",
    {
      p_list_id: listId,
    }
  );

  if (error) throw error;

  const [list, items] = await Promise.all([
    getShoppingList(userId),
    getShoppingListItems(userId, listId),
  ]);

  return {
    list,
    items,
  };
}
