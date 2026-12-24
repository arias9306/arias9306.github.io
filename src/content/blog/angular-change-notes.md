---
date: 2024-07-07
title: Angular Change Detection Notes
description: Angular's change detection mechanism is one of its most powerful features, ensuring that the user interface (UI) stays in sync with the application state. However, it can also be a bit of a black box, especially for new developers. In this post, we'll demystify Angular change detection by highlighting some key points that will help you better understand and optimize your Angular applications.
tags: ['angular', 'change-detection']
category: Angular
---

Angular's change detection mechanism is one of its most powerful features, ensuring that the user interface (UI) stays in sync with the application state. However, it can also be a bit of a black box, especially for new developers. In this post, we'll demystify Angular change detection by highlighting some key points that will help you better understand and optimize your Angular applications.

:::note
This post was updated for Angular v22. Two defaults changed since it was first published: new applications are **zoneless** since v21, and components use **`OnPush`** since v22. The old `Default` strategy is now called `Eager`.
:::

Triggering of the change detection cycle can happen due to one of following reasons:

- A signal that is read in a template has changed.
- An event listener in a template or a host binding runs.
- An input is updated with `ComponentRef.setInput()`.
- Manual trigger, for example `markForCheck()` (the `async` pipe calls it for you).
- Only with Zone.js: any async call such as setTimeout, event listeners, promises and so on.

## Zone.js and Zoneless

Before v21, Angular used Zone.js by default. What Zone.js does is basically “monkey-patching” the native browser’s async methods to trigger the change detection so that we don’t have to trigger it manually. That is because in most cases there are changes that happened after an async operation.

Without Zone.js, Angular only runs change detection when it is notified by one of the other reasons of the list. This means that changing a plain property inside a `setTimeout` does not update the view, but changing a signal does.

If your application still needs Zone.js, you can enable it with `provideZoneChangeDetection()`.

More details here: [Angular without ZoneJS](https://angular.dev/guide/zoneless)

## Important Methods

- `ApplicationRef.tick()` runs the change detection on the whole application’s View Tree starting with the root View
- `ChangeDetectorRef.detectChanges()` performs a local change detection i.e. detects changes in the current View and all children Views
- `ChangeDetectorRef.markForCheck()` marks the current View and its ancestors dirty which will be checked in the next change detection cycle. (next detection cycle is commonly the next tick)
- `NgZone.run()` (only useful with Zone.js) runs the code in the passed callback function inside the Angular zone i.e. all changes will be picked up by the change detection
- `NgZone.runOutsideAngular()` (only useful with Zone.js) runs the code in the callback function outside the Angular zone which enables preventing the change detection from being triggered

## Change Detection Strategies

### Eager (before v22, Default)

With this strategy, a component is checked every time change detection reaches it, even if none of its properties have changed. With Zone.js this can happen on every async event of the application.

Since v22 you have to ask for it with `changeDetection: ChangeDetectionStrategy.Eager`. The `Default` name still works, but it is deprecated. When you run `ng update` to v22, a migration adds `Eager` to the components that did not set a strategy, so they keep the old behavior.

The `Eager` strategy is more straightforward to use but can be less efficient for complex applications, as it may trigger unnecessary change detection cycles and lead to (sometimes massive) performance issues.

### OnPush

This is the default strategy since v22. With the `OnPush` strategy, only components marked as dirty will be checked.

For inputs, Angular only checks for reference changes. If the reference remains the same, Angular assumes that the data has not changed and skips the change detection for that component and its children.

When using `OnPush`, you need to be careful to only modify the component’s properties by creating new references (e.g. using immutable data structures) to trigger the change detection correctly.

The `OnPush` strategy is more performant, especially for large and complex applications, as it reduces the number of change detection cycles and improves the overall application performance by also updating only some components of the tree.

The `markForCheck()` method marks all parents dirty and the next tick will check them for change detection.

To sum it up, when using OnPush strategy Angular will run change detection if:

- An input is updated (by reference, not value!)
- A signal read in the template changes
- Change detection is run manually by using `detectChanges()` or `markForCheck()`
- An event is fired from the template of a component or any of its children components (for example a `(click)`).
- We use the `async` pipe in the template, because it subscribes to the Observable and calls `markForCheck()` on every new value.

Note that `setTimeout` calls and event listeners that are not from the template do not mark an `OnPush` component as dirty by themselves. Update a signal or call `markForCheck()` inside them.

## Articles

- [Change Detection Fundamentals in Angular](https://medium.com/@antoniopk/angular-change-detection-explained-169aea595423)
- [Everything you need to know about change detection in Angular](https://angularindepth.com/posts/1053/everything-you-need-to-know-about-change-detection-in-angular)

## Videos

- [NG-NL 2016: Pascal Precht - Angular 2 Change Detection Explained](https://www.youtube.com/watch?v=CUxD91DWkGM&ab_channel=NG-NL)
- [Change Detection in Angular Pt.1 - View Checking](https://www.youtube.com/watch?v=hZOauXaO8Z8&ab_channel=DecodedFrontend)
- [Change Detection in Angular Pt.2 - The Role of ZoneJS (2023)](https://www.youtube.com/watch?v=Ys7xdebd66Y&ab_channel=DecodedFrontend)
- [Change Detection in Angular Pt.3 - OnPush Change Detection Strategy](https://www.youtube.com/watch?v=WAu7omIoerM&ab_channel=DecodedFrontend)

## More Useful Links

- [Visual Change Detection Process](https://jeanmeche.github.io/angular-change-detection/)
