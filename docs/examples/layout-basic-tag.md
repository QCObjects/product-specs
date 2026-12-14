# Layout-basic tag

Source animation: `svg-code-examples/qcobjects-layout-basic-tag.svg`.

```html
<layout-basic cached=true 
              controllerClass=LayoutController>
</layout-basic>
<script>
  RegisterWidget("layout-basic")
</script>
```

`RegisterWidget` upgrades default to `shadowed="true"` when the attribute is
absent. Add `shadowed="false"` to keep this widget in the light DOM when its
layout must inherit global page styles.
