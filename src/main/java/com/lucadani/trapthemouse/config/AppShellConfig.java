package com.lucadani.trapthemouse.config;

import com.vaadin.flow.component.page.AppShellConfigurator;
import com.vaadin.flow.component.page.Meta;
import com.vaadin.flow.server.AppShellSettings;

@Meta(name = "darkreader-lock", content = "")
@Meta(name = "color-scheme", content = "dark")
public class AppShellConfig implements AppShellConfigurator {
  @Override
  public void configurePage(AppShellSettings settings) {
    settings.addFavIcon("icon", "favicon.png", "64x64");
  }
}
