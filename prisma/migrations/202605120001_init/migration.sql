CREATE TABLE [dbo].[Customer] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [phone] NVARCHAR(1000) NOT NULL,
    [address] NVARCHAR(1000) NOT NULL,
    [tag] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Customer_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Customer_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[Product] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL,
    [price] INT NOT NULL,
    [unitLabel] NVARCHAR(1000) NOT NULL,
    [imageUrl] NVARCHAR(1000),
    [turnaround] NVARCHAR(1000) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Product_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Product_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Product_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[ServiceOption] (
    [id] NVARCHAR(1000) NOT NULL,
    [label] NVARCHAR(1000) NOT NULL,
    [turnaround] NVARCHAR(1000) NOT NULL,
    [multiplier] FLOAT(53) NOT NULL,
    [accent] NVARCHAR(1000) NOT NULL,
    [sortOrder] INT NOT NULL CONSTRAINT [ServiceOption_sortOrder_df] DEFAULT 0,
    [isActive] BIT NOT NULL CONSTRAINT [ServiceOption_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ServiceOption_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [ServiceOption_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[AppUser] (
    [id] NVARCHAR(1000) NOT NULL,
    [username] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [role] NVARCHAR(1000) NOT NULL,
    [shift] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [AppUser_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [AppUser_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [AppUser_username_key] UNIQUE NONCLUSTERED ([username])
);

CREATE TABLE [dbo].[LaundryOrder] (
    [id] NVARCHAR(1000) NOT NULL,
    [invoiceNo] NVARCHAR(1000) NOT NULL,
    [customerId] NVARCHAR(1000),
    [customerName] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LaundryOrder_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [dueDate] DATETIME2 NOT NULL,
    [cashier] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [LaundryOrder_status_df] DEFAULT 'Received',
    [paymentStatus] NVARCHAR(1000) NOT NULL CONSTRAINT [LaundryOrder_paymentStatus_df] DEFAULT 'Unpaid',
    [notes] NVARCHAR(1000) NOT NULL CONSTRAINT [LaundryOrder_notes_df] DEFAULT '',
    [amountPaid] INT NOT NULL CONSTRAINT [LaundryOrder_amountPaid_df] DEFAULT 0,
    [totalAmount] INT NOT NULL CONSTRAINT [LaundryOrder_totalAmount_df] DEFAULT 0,
    [totalWeight] FLOAT(53) NOT NULL CONSTRAINT [LaundryOrder_totalWeight_df] DEFAULT 0,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [LaundryOrder_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [LaundryOrder_invoiceNo_key] UNIQUE NONCLUSTERED ([invoiceNo])
);

CREATE TABLE [dbo].[OrderItem] (
    [id] NVARCHAR(1000) NOT NULL,
    [orderId] NVARCHAR(1000) NOT NULL,
    [productId] NVARCHAR(1000),
    [name] NVARCHAR(1000) NOT NULL,
    [quantity] FLOAT(53) NOT NULL,
    [price] INT NOT NULL,
    [subtotal] INT NOT NULL,
    [unitLabel] NVARCHAR(1000) NOT NULL,
    [serviceId] NVARCHAR(1000),
    [serviceLabel] NVARCHAR(1000),
    [serviceMultiplier] FLOAT(53),
    CONSTRAINT [OrderItem_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[PaymentRecord] (
    [id] NVARCHAR(1000) NOT NULL,
    [orderId] NVARCHAR(1000),
    [invoiceNo] NVARCHAR(1000) NOT NULL,
    [customerName] NVARCHAR(1000) NOT NULL,
    [amount] INT NOT NULL,
    [date] DATETIME2 NOT NULL CONSTRAINT [PaymentRecord_date_df] DEFAULT CURRENT_TIMESTAMP,
    [method] NVARCHAR(1000) NOT NULL,
    [kind] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL,
    [cashier] NVARCHAR(1000) NOT NULL,
    [remainingBalance] INT NOT NULL CONSTRAINT [PaymentRecord_remainingBalance_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [PaymentRecord_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [PaymentRecord_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[ExpenseRecord] (
    [id] NVARCHAR(1000) NOT NULL,
    [category] NVARCHAR(1000) NOT NULL,
    [amount] INT NOT NULL,
    [date] DATETIME2 NOT NULL CONSTRAINT [ExpenseRecord_date_df] DEFAULT CURRENT_TIMESTAMP,
    [note] NVARCHAR(1000) NOT NULL,
    [createdBy] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ExpenseRecord_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [ExpenseRecord_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE TABLE [dbo].[AttendanceRecord] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000),
    [employeeName] NVARCHAR(1000) NOT NULL,
    [role] NVARCHAR(1000) NOT NULL,
    [date] DATETIME2 NOT NULL,
    [clockIn] DATETIME2 NOT NULL,
    [clockOut] DATETIME2,
    [photoLabel] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL,
    [location] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [AttendanceRecord_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [AttendanceRecord_pkey] PRIMARY KEY CLUSTERED ([id])
);

CREATE INDEX [Customer_name_idx] ON [dbo].[Customer]([name]);
CREATE INDEX [Product_name_idx] ON [dbo].[Product]([name]);
CREATE INDEX [Product_type_idx] ON [dbo].[Product]([type]);
CREATE INDEX [AppUser_role_idx] ON [dbo].[AppUser]([role]);
CREATE INDEX [LaundryOrder_createdAt_idx] ON [dbo].[LaundryOrder]([createdAt]);
CREATE INDEX [LaundryOrder_status_idx] ON [dbo].[LaundryOrder]([status]);
CREATE INDEX [LaundryOrder_paymentStatus_idx] ON [dbo].[LaundryOrder]([paymentStatus]);
CREATE INDEX [LaundryOrder_customerName_idx] ON [dbo].[LaundryOrder]([customerName]);
CREATE INDEX [OrderItem_orderId_idx] ON [dbo].[OrderItem]([orderId]);
CREATE INDEX [OrderItem_productId_idx] ON [dbo].[OrderItem]([productId]);
CREATE INDEX [PaymentRecord_date_idx] ON [dbo].[PaymentRecord]([date]);
CREATE INDEX [PaymentRecord_invoiceNo_idx] ON [dbo].[PaymentRecord]([invoiceNo]);
CREATE INDEX [PaymentRecord_status_idx] ON [dbo].[PaymentRecord]([status]);
CREATE INDEX [ExpenseRecord_date_idx] ON [dbo].[ExpenseRecord]([date]);
CREATE INDEX [ExpenseRecord_category_idx] ON [dbo].[ExpenseRecord]([category]);
CREATE INDEX [AttendanceRecord_date_idx] ON [dbo].[AttendanceRecord]([date]);
CREATE INDEX [AttendanceRecord_userId_idx] ON [dbo].[AttendanceRecord]([userId]);

ALTER TABLE [dbo].[LaundryOrder] ADD CONSTRAINT [LaundryOrder_customerId_fkey] FOREIGN KEY ([customerId]) REFERENCES [dbo].[Customer]([id]) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE [dbo].[OrderItem] ADD CONSTRAINT [OrderItem_orderId_fkey] FOREIGN KEY ([orderId]) REFERENCES [dbo].[LaundryOrder]([id]) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE [dbo].[OrderItem] ADD CONSTRAINT [OrderItem_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[Product]([id]) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE [dbo].[PaymentRecord] ADD CONSTRAINT [PaymentRecord_orderId_fkey] FOREIGN KEY ([orderId]) REFERENCES [dbo].[LaundryOrder]([id]) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE [dbo].[AttendanceRecord] ADD CONSTRAINT [AttendanceRecord_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[AppUser]([id]) ON DELETE SET NULL ON UPDATE CASCADE;
