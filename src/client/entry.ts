if (["/3d", "/3d/"].includes(location.pathname)) {
  import("./studio/game").catch(() => {
    document.body.textContent =
      "A 3D stúdió nem indult el. Ellenőrizd a WebGL 2 támogatást és frissítsd az oldalt.";
  });
} else {
  void import("./main");
}
