import React, { useState } from "react";
import * as Checkbox from "@radix-ui/react-checkbox";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Label from "@radix-ui/react-label";
import * as Select from "@radix-ui/react-select";
import * as Switch from "@radix-ui/react-switch";
import * as Tabs from "@radix-ui/react-tabs";
import { createAccessiblePrimitives } from "@momken/sdui-primitives";

const reactAdapter = {
  createElement(
    type: React.ElementType,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ): React.ReactElement {
    return React.createElement(
      type,
      props as React.Attributes & Record<string, unknown>,
      ...(children as React.ReactNode[]),
    );
  },
};

const primitives = createAccessiblePrimitives(reactAdapter, {
  "Label.Root": Label.Root,
  "Checkbox.Root": Checkbox.Root,
  "Switch.Root": Switch.Root,
  "Dialog.Root": Dialog.Root,
  "Dialog.Trigger": Dialog.Trigger,
  "Dialog.Portal": Dialog.Portal,
  "Dialog.Overlay": Dialog.Overlay,
  "Dialog.Content": Dialog.Content,
  "Dialog.Title": Dialog.Title,
  "Dialog.Description": Dialog.Description,
  "Dialog.Close": Dialog.Close,
  "Select.Root": Select.Root,
  "Select.Trigger": Select.Trigger,
  "Select.Value": Select.Value,
  "Select.Content": Select.Content,
  "Select.Item": Select.Item,
  "DropdownMenu.Root": DropdownMenu.Root,
  "DropdownMenu.Trigger": DropdownMenu.Trigger,
  "DropdownMenu.Content": DropdownMenu.Content,
  "DropdownMenu.Item": DropdownMenu.Item,
  "DropdownMenu.Separator": DropdownMenu.Separator,
  "Tabs.Root": Tabs.Root,
  "Tabs.List": Tabs.List,
  "Tabs.Trigger": Tabs.Trigger,
  "Tabs.Content": Tabs.Content,
});

export function RadixPrimitivesDemo(): React.ReactElement {
  const [updates, setUpdates] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [department, setDepartment] = useState("finance");
  const [actionMessage, setActionMessage] = useState("لم يتم تنفيذ إجراء بعد");

  return (
    <main className="radix-demo" lang="ar">
      <header className="radix-demo-header">
        <a href="/" className="radix-back-link">
          العودة إلى Playground
        </a>
        <p className="eyebrow">MOMKEN · HOST ADAPTER</p>
        <h1>مكوّنات واجهة تفاعلية</h1>
        <p className="muted">
          عرض حي لمكوّنات React المرتبطة بمكتبة Radix UI الفعلية، مع دعم لوحة
          المفاتيح واتجاه RTL.
        </p>
      </header>

      <section className="radix-demo-grid" aria-label="مكتبة المكونات">
        <article className="radix-demo-card">
          <h2>عناصر الإدخال</h2>
          <div className="radix-demo-field">
            <primitives.FieldLabel htmlFor="demo-name">
              اسم المستخدم
            </primitives.FieldLabel>
            <primitives.TextField
              id="demo-name"
              name="name"
              defaultValue="مستخدم تجريبي"
            />
          </div>
          <div className="radix-demo-choice">
            <primitives.Checkbox
              checked={updates}
              onCheckedChange={(value: boolean | "indeterminate") =>
                setUpdates(value === true)
              }
              aria-labelledby="updates-label"
            >
              <Checkbox.Indicator>✓</Checkbox.Indicator>
            </primitives.Checkbox>
            <primitives.FieldLabel id="updates-label">
              استلام التحديثات
            </primitives.FieldLabel>
          </div>
          <p className="radix-demo-state" role="status">
            حالة التحديثات: {updates ? "مفعّلة" : "متوقفة"}
          </p>
          <div className="radix-demo-choice">
            <primitives.Switch
              checked={notifications}
              onCheckedChange={setNotifications}
              aria-labelledby="notifications-label"
            >
              <span className="radix-switch-thumb" aria-hidden="true" />
            </primitives.Switch>
            <primitives.FieldLabel id="notifications-label">
              تفعيل الإشعارات
            </primitives.FieldLabel>
          </div>
          <p className="radix-demo-state" role="status">
            الإشعارات: {notifications ? "مفعّلة" : "متوقفة"}
          </p>
        </article>

        <article className="radix-demo-card">
          <h2>القوائم والإجراءات</h2>
          <div className="radix-demo-field">
            <primitives.FieldLabel htmlFor="department-trigger">
              القسم
            </primitives.FieldLabel>
            <primitives.Select value={department} onValueChange={setDepartment}>
              <primitives.SelectTrigger
                id="department-trigger"
                aria-label="القسم"
              >
                <primitives.SelectValue placeholder="اختر القسم" />
              </primitives.SelectTrigger>
              <primitives.SelectContent>
                <primitives.SelectItem value="finance">
                  المالية
                </primitives.SelectItem>
                <primitives.SelectItem value="hr">
                  الموارد البشرية
                </primitives.SelectItem>
                <primitives.SelectItem value="operations">
                  العمليات
                </primitives.SelectItem>
              </primitives.SelectContent>
            </primitives.Select>
            <p className="radix-demo-state" role="status">
              القسم المحدد:{" "}
              {department === "finance"
                ? "المالية"
                : department === "hr"
                  ? "الموارد البشرية"
                  : "العمليات"}
            </p>
          </div>
          <primitives.DropdownMenu>
            <primitives.DropdownMenuTrigger
              aria-label="الإجراءات"
              className="sdui-button"
            >
              الإجراءات
            </primitives.DropdownMenuTrigger>
            <primitives.DropdownMenuContent align="start">
              <primitives.DropdownMenuItem
                onSelect={() => setActionMessage("تم نسخ السجل")}
              >
                نسخ السجل
              </primitives.DropdownMenuItem>
              <primitives.DropdownMenuSeparator />
              <primitives.DropdownMenuItem
                onSelect={() => setActionMessage("تم تحديث السجل")}
              >
                تحديث السجل
              </primitives.DropdownMenuItem>
            </primitives.DropdownMenuContent>
          </primitives.DropdownMenu>
          <p className="radix-demo-state" role="status">
            {actionMessage}
          </p>
        </article>

        <article className="radix-demo-card">
          <h2>التبويبات</h2>
          <primitives.Tabs defaultValue="profile">
            <primitives.TabsList aria-label="إعدادات الحساب">
              <primitives.TabsTrigger value="profile">
                الملف الشخصي
              </primitives.TabsTrigger>
              <primitives.TabsTrigger value="security">
                الأمان
              </primitives.TabsTrigger>
            </primitives.TabsList>
            <primitives.TabsContent value="profile">
              <p>بيانات الملف الشخصي وإعدادات الحساب الأساسية.</p>
            </primitives.TabsContent>
            <primitives.TabsContent value="security">
              <p>إعدادات الأمان والتحقق من الهوية.</p>
            </primitives.TabsContent>
          </primitives.Tabs>
        </article>

        <article className="radix-demo-card">
          <h2>النوافذ المنبثقة</h2>
          <primitives.Dialog>
            <primitives.DialogTrigger className="sdui-button">
              فتح نافذة الإعدادات
            </primitives.DialogTrigger>
            <primitives.DialogPortal>
              <primitives.DialogOverlay />
              <primitives.DialogContent aria-describedby="settings-description">
                <primitives.DialogTitle>إعدادات الحساب</primitives.DialogTitle>
                <primitives.DialogDescription id="settings-description">
                  هذه نافذة حقيقية تدير التركيز وتدعم الإغلاق بلوحة المفاتيح.
                </primitives.DialogDescription>
                <div className="radix-dialog-actions">
                  <primitives.DialogClose
                    className="sdui-button"
                    variant="secondary"
                  >
                    إغلاق
                  </primitives.DialogClose>
                </div>
              </primitives.DialogContent>
            </primitives.DialogPortal>
          </primitives.Dialog>
        </article>
      </section>
      <footer className="radix-demo-footer">
        هذه أمثلة تفاعلية باستخدام حزم Radix الفعلية، وليست بدائل وهمية. صلاحيات
        البيانات والإجراءات الحساسة تبقى لدى الخادم.
      </footer>
    </main>
  );
}
