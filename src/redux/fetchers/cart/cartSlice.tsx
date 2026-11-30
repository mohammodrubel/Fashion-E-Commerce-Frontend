import { Product } from "@/lib/type";
import { addedQuantity, cartTotal } from "@/lib/cart";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { toast } from "sonner";


type CartLine = Product & { quantity: number };

interface CartState {
  product: CartLine[];
  totalQuantity: number;
  totalAmount: number;
  // Optional: carts persisted before coupons existed do not have it.
  couponCode?: string | null;
}

const initialState: CartState = {
  product: [],
  totalQuantity: 0,
  totalAmount: 0,
  couponCode: null,
};


const isSameLine = (item: any, id: string, sizeId?: string, colorId?: string) =>
  item.id === id &&
  (item.sizeId ?? null) === (sizeId ?? null) &&
  (item.colorId ?? null) === (colorId ?? null);

const recalculate = (state: CartState) => {
  state.totalAmount = cartTotal(state.product);
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<Product & { quantity?: number }>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload = action.payload as any;
      const wanted = Math.max(Math.floor(action.payload.quantity ?? 1), 1);
      const existingLine = state.product.find((item) =>
        isSameLine(item, payload.id, payload.sizeId, payload.colorId)
      );
      const stock = payload.stock as number | undefined;

      if (existingLine) {
        const { quantity, capped } = addedQuantity(existingLine.quantity, wanted, stock);
        if (quantity === existingLine.quantity) {
          toast.error("Maximum available stock reached.");
          return;
        }

        const added = quantity - existingLine.quantity;
        existingLine.quantity = quantity;
        existingLine.price = action.payload.price;

        state.totalQuantity += added;
        recalculate(state);

        if (capped) toast.warning(`Only ${stock} in stock — quantity adjusted`);
        else toast.info("Quantity increased in cart ");
      } else {
        if (stock !== undefined && stock < 1) {
          toast.error("Out of stock");
          return;
        }

        const { quantity, capped } = addedQuantity(0, wanted, stock);
        state.product.push({ ...action.payload, quantity });

        state.totalQuantity += quantity;
        recalculate(state);

        if (capped) toast.warning(`Only ${stock} in stock — quantity adjusted`);
        else toast.success("Product added to cart ");
      }
    },

    incrementQuantity: (
      state,
      action: PayloadAction<{ id: string; sizeId?: string; colorId?: string }>
    ) => {
      const existingLine = state.product.find((item) =>
        isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );

      if (existingLine) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const stock = (existingLine as any).stock as number | undefined;
        if (stock !== undefined && existingLine.quantity + 1 > stock) {
          toast.error("Maximum available stock reached.");
          return;
        }

        existingLine.quantity += 1;
        state.totalQuantity += 1;
        state.totalAmount += existingLine.price;

        toast.success("Quantity increased ");
      }
    },

    decrementQuantity: (
      state,
      action: PayloadAction<{ id: string; sizeId?: string; colorId?: string }>
    ) => {
      const existingLine = state.product.find((item) =>
        isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );

      if (!existingLine) return;

      if (existingLine.quantity > 1) {
        existingLine.quantity -= 1;
        state.totalQuantity -= 1;
        state.totalAmount -= existingLine.price;

        toast.info("Quantity decreased ");
      } else {
        state.product = state.product.filter(
          (item) => !isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
        );

        state.totalQuantity -= 1;
        state.totalAmount -= existingLine.price;

        toast.error("Product removed from cart ");
      }
    },

    setQuantity: (
      state,
      action: PayloadAction<{ id: string; sizeId?: string; colorId?: string; quantity: number }>
    ) => {
      const existingLine = state.product.find((item) =>
        isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );
      if (!existingLine) return;

      // Reject non-numeric, negative, zero, or fractional input outright.
      if (!Number.isFinite(action.payload.quantity) || !Number.isInteger(action.payload.quantity) || action.payload.quantity < 1) {
        toast.error("Enter a valid quantity.");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const stock = (existingLine as any).stock as number | undefined;
      let quantity = action.payload.quantity;
      if (stock !== undefined && quantity > stock) {
        quantity = stock;
        toast.error("Maximum available stock reached.");
      }

      const diff = quantity - existingLine.quantity;
      existingLine.quantity = quantity;
      state.totalQuantity += diff;
      state.totalAmount += diff * existingLine.price;
    },
    syncStock: (
      state,
      action: PayloadAction<{ id: string; sizeId?: string; colorId?: string; stock: number }>
    ) => {
      const existingLine = state.product.find((item) =>
        isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );
      if (!existingLine) return;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (existingLine as any).stock = action.payload.stock;

      if (existingLine.quantity > action.payload.stock) {
        const dropped = existingLine.quantity - action.payload.stock;
        state.totalQuantity -= dropped;
        state.totalAmount -= existingLine.price * dropped;

        if (action.payload.stock <= 0) {
          state.product = state.product.filter(
            (item) => !isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
          );
          toast.error("That variant is now out of stock — removed from cart.");
        } else {
          existingLine.quantity = action.payload.stock;
          toast.warning(`Stock changed — only ${action.payload.stock} available now.`);
        }
      }
    },

    removeItem: (
      state,
      action: PayloadAction<{ id: string; sizeId?: string; colorId?: string }>
    ) => {
      const existingLine = state.product.find((item) =>
        isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );

      if (!existingLine) return;

      state.totalQuantity -= existingLine.quantity;
      state.totalAmount -= existingLine.price * existingLine.quantity;
      state.product = state.product.filter(
        (item) => !isSameLine(item, action.payload.id, action.payload.sizeId, action.payload.colorId)
      );

      toast.error("Product removed from cart ");
    },
    changeVariant: (
      state,
      action: PayloadAction<{
        id: string;
        currentSizeId?: string;
        currentColorId?: string;
        sizeId?: string;
        colorId?: string;
        price: number;
        stock?: number;
      }>
    ) => {
      const { id, currentSizeId, currentColorId, sizeId, colorId, price, stock } = action.payload;
      const existingLine = state.product.find((item) => isSameLine(item, id, currentSizeId, currentColorId));
      if (!existingLine) return;

      const targetLine = state.product.find(
        (item) => item !== existingLine && isSameLine(item, id, sizeId, colorId)
      );

      if (targetLine) {
        // Merge into the line that already has this variant.
        let mergedQuantity = targetLine.quantity + existingLine.quantity;
        if (stock !== undefined && mergedQuantity > stock) {
          mergedQuantity = stock;
          toast.warning(`Only ${stock} in stock — quantity adjusted`);
        } else {
          toast.success("Cart item updated ");
        }

        state.totalAmount -= existingLine.price * existingLine.quantity;
        state.totalAmount -= targetLine.price * targetLine.quantity;
        state.totalAmount += price * mergedQuantity;
        state.totalQuantity -= existingLine.quantity + targetLine.quantity - mergedQuantity;

        targetLine.quantity = mergedQuantity;
        targetLine.price = price;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (targetLine as any).stock = stock;

        state.product = state.product.filter((item) => item !== existingLine);
        return;
      }

      state.totalAmount += (price - existingLine.price) * existingLine.quantity;
      existingLine.price = price;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (existingLine as any).sizeId = sizeId;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (existingLine as any).colorId = colorId;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (existingLine as any).stock = stock;

      if (stock !== undefined && existingLine.quantity > stock) {
        const dropped = existingLine.quantity - stock;
        state.totalQuantity -= dropped;
        state.totalAmount -= price * dropped;

        if (stock <= 0) {
          state.product = state.product.filter((item) => item !== existingLine);
          toast.error("That variant is out of stock — removed from cart");
        } else {
          existingLine.quantity = stock;
          toast.warning(`Only ${stock} in stock — quantity adjusted`);
        }
      } else {
        toast.success("Cart item updated ");
      }
    },

    applyCoupon: (state, action: PayloadAction<string>) => {
      state.couponCode = action.payload;
    },

    removeCoupon: (state) => {
      state.couponCode = null;
    },

    // Silent reset once the cart has become an order.
    clearCartAfterOrder: (state) => {
      state.product = [];
      state.totalAmount = 0;
      state.totalQuantity = 0;
      state.couponCode = null;
    },

    removeCart: (state) => {
      if (state.product.length === 0) {
        toast.warning("Cart is already empty ");
        return;
      }

      state.product = [];
      state.totalAmount = 0;
      state.totalQuantity = 0;
      state.couponCode = null;

      toast.success("Cart cleared ");
    },
  },
});

export const {
  addToCart,
  incrementQuantity,
  decrementQuantity,
  setQuantity,
  syncStock,
  changeVariant,
  removeItem,
  removeCart,
  applyCoupon,
  removeCoupon,
  clearCartAfterOrder,
} = cartSlice.actions;

export default cartSlice.reducer;
