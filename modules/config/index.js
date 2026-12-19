(function () {
  window.LPOpenCode = window.LPOpenCode || {};

  const PLUGIN_ID = 'com.kariumi.opco';
  const DEFAULTS = {
    serverPassword: '',
    acodePort: 4130,
    scale: 100,
    hideHeaderLandscape: true
  };

  class ConfigManager {
    constructor(pluginId) {
      this.pluginId = pluginId || PLUGIN_ID;
      this.defaults = { ...DEFAULTS };
      this.settings = (window.acode && acode.require('settings')) || null;
      this._ensure();
    }

    _ensure() {
      if (!this.settings) return;
      const current = this.settings.value[this.pluginId];
      if (!current || typeof current !== 'object') {
        this.settings.value[this.pluginId] = { ...this.defaults };
        this.settings.update(false);
        return;
      }
      const merged = Object.assign({}, this.defaults);
      Object.keys(this.defaults).forEach((k) => {
        if (current[k] !== undefined) merged[k] = current[k];
      });
      this.settings.value[this.pluginId] = merged;
      this.settings.update(false);
    }

    get(key) {
      if (key === undefined) {
        if (this.settings && this.settings.value[this.pluginId]) {
          return Object.assign({}, this.defaults, this.settings.value[this.pluginId]);
        }
        return { ...this.defaults };
      }
      if (this.settings && this.settings.value[this.pluginId]) {
        const val = this.settings.value[this.pluginId][key];
        return val !== undefined ? val : this.defaults[key];
      }
      return this.defaults[key];
    }

    set(key, value) {
      if (!this.settings) return;
      if (!this.settings.value[this.pluginId] || typeof this.settings.value[this.pluginId] !== 'object') {
        this.settings.value[this.pluginId] = { ...this.defaults };
      }
      this.settings.value[this.pluginId][key] = value;
      this.settings.update(false);
    }

    getSettingsList() {
      return [
        {
          key: 'acodePort',
          text: 'OpenCode Port',
          info: 'Puerto local del servidor OpenCode en Acode (default 4130)',
          value: this.get('acodePort'),
          prompt: 'OpenCode Port',
          promptType: 'number'
        },
        {
          key: 'scale',
          text: 'Iframe Scale (%)',
          info: 'Escala de la interfaz web (70-150, default 100)',
          value: this.get('scale'),
          prompt: 'Iframe Scale (%)',
          promptType: 'number'
        },
        {
          key: 'hideHeaderLandscape',
          text: 'Hide header in landscape',
          info: 'Oculta la barra superior en modo horizontal',
          checkbox: !!this.get('hideHeaderLandscape'),
          value: !!this.get('hideHeaderLandscape')
        }
      ];
    }
  }

  window.LPOpenCode.PLUGIN_ID = PLUGIN_ID;
  window.LPOpenCode.DEFAULTS = DEFAULTS;
  window.LPOpenCode.ConfigManager = ConfigManager;
})();
