// Next appelle ce hook dans la transition de navigation, après validation du clic.
// Le bandeau n’a besoin ni de l’adresse ni de ses éventuels paramètres privés.
export function onRouterTransitionStart() {
  window.dispatchEvent(new Event('studio:navigation'))
}
